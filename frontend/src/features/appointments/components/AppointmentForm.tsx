'use client'

import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import type { Service } from '@/features/services/services.types';
import { useCreateAppointmentMutation } from '../appointmentsApi';
import type { BarberOption } from '../appointments.types';
import {
    MIN_BOOKING_ADVANCE_MINUTES,
    formatDateTime,
    formatMXN,
    mapAppointmentError,
    minutesUntil,
} from '../appointments.utils';
import { ClientSelectorField } from './ClientSelectorField';

const appointmentFormSchema = z.object({
    clientId: z.string().trim().min(1, 'El cliente es obligatorio'),
    barberProfileId: z.string().min(1, 'Selecciona un Barbero'),
    serviceId: z.string().min(1, 'Selecciona un servicio'),
    scheduledAt: 
    z.string()
    .min(1, 'Selecciona fecha y hora')
    .refine((value) =>{
        const date = new Date(value);
        return (
            !Number.isNaN(date.getTime()) &&
            minutesUntil(date.toISOString()) >= MIN_BOOKING_ADVANCE_MINUTES
        );
    }, `La cita debe agendarse con al menos ${MIN_BOOKING_ADVANCE_MINUTES} minutos de anticipacion`),

});

type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;

interface AppointmentFormProps {
    open: boolean;
    onClose: () => void;
    onCreated: () => void;
    barberOptions: BarberOption[];
    services: Service[];
    defaultBarberProfileId?: string;
}

function emptyValues(defaultBarberProfileId: string | undefined): AppointmentFormValues {
    return {
        clientId: '',
        barberProfileId: defaultBarberProfileId ?? '',
        serviceId: '',
        scheduledAt: ''
    };
}

export function AppointmentForm({
    open, 
    onClose,
    onCreated,
    barberOptions,
    services,
    defaultBarberProfileId,
}: AppointmentFormProps): ReactElement {
    const [createAppointment, { isLoading }] = useCreateAppointmentMutation();
    const [submitError, setSubmitError] = useState<string | null>(null);

    const {
        control,
        handleSubmit,
        reset,
        watch,
        formState: { errors },

    } = useForm<AppointmentFormValues>({
        resolver: zodResolver(appointmentFormSchema),
        defaultValues: emptyValues(defaultBarberProfileId)
    });

    useEffect(() =>{
        if(open) {
            reset(emptyValues(defaultBarberProfileId));
            setSubmitError(null);
        }
    }, [open, reset, defaultBarberProfileId]);

    const activeServices = useMemo(() => services.filter((service) => service.isActive), [services]);

    const serviceId = watch('serviceId');
    const scheduledAt = watch('scheduledAt');

    const selectedService = useMemo(
        () => activeServices.find((service) => service.id === serviceId),
        [activeServices, serviceId],
    );

    const estimatedEnd = useMemo<Date | null>(() => {
        if (!selectedService || !scheduledAt) {
        return null;
        }
        const start = new Date(scheduledAt);
        if (Number.isNaN(start.getTime())) {
        return null;
        }
        return new Date(start.getTime() + selectedService.durationMinutes * 60000);
    }, [selectedService, scheduledAt]);

    const onSubmit = async (values: AppointmentFormValues): Promise<void> => {
        setSubmitError(null);
        try {
        await createAppointment({
            clientId: values.clientId.trim(),
            barberProfileId: values.barberProfileId,
            serviceId: values.serviceId,
            scheduledAt: new Date(values.scheduledAt).toISOString(),
        }).unwrap();
        onCreated();
        onClose();
        } catch (error: unknown) {
        setSubmitError(mapAppointmentError(error));
        }
    };

    return (
        <Dialog open={open} onClose={isLoading ? undefined : onClose} fullWidth maxWidth="sm">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <DialogTitle>Nueva cita</DialogTitle>
            <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
                {submitError && <Alert severity="error">{submitError}</Alert>}

                <Controller
                name="clientId"
                control={control}
                render={({ field }) => (
                    <ClientSelectorField
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={Boolean(errors.clientId)}
                    helperText={errors.clientId?.message}
                    disabled={isLoading}
                    />
                )}
                />

                <Controller
                name="barberProfileId"
                control={control}
                render={({ field }) => (
                    <TextField
                    select
                    label="Barbero"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={Boolean(errors.barberProfileId)}
                    helperText={errors.barberProfileId?.message}
                    disabled={isLoading}
                    fullWidth
                    required
                    slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
                    >
                    <MenuItem value="" disabled>
                        Selecciona un barbero
                    </MenuItem>
                    {barberOptions.map((barber) => (
                        <MenuItem key={barber.id} value={barber.id}>
                        {barber.label}
                        </MenuItem>
                    ))}
                    </TextField>
                )}
                />

                <Controller
                name="serviceId"
                control={control}
                render={({ field }) => (
                    <TextField
                    select
                    label="Servicio"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={Boolean(errors.serviceId)}
                    helperText={errors.serviceId?.message}
                    disabled={isLoading}
                    fullWidth
                    required
                    slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
                    >
                    <MenuItem value="" disabled>
                        Selecciona un servicio
                    </MenuItem>
                    {activeServices.map((service) => (
                        <MenuItem key={service.id} value={service.id}>
                        {service.name} · {service.durationMinutes} min · {formatMXN(Number(service.price))}
                        </MenuItem>
                    ))}
                    </TextField>
                )}
                />

                <Controller
                name="scheduledAt"
                control={control}
                render={({ field }) => (
                    <TextField
                    type="datetime-local"
                    label="Fecha y hora"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={Boolean(errors.scheduledAt)}
                    helperText={errors.scheduledAt?.message}
                    disabled={isLoading}
                    fullWidth
                    required
                    slotProps={{ inputLabel: { shrink: true } }}
                    />
                )}
                />

                {selectedService && (
                <Stack spacing={0.5}>
                    <Typography variant="body2" color="text.secondary">
                    Fin estimado: {estimatedEnd ? formatDateTime(estimatedEnd) : '—'}
                    </Typography>
                    <Typography variant="subtitle1">
                    Total: {formatMXN(Number(selectedService.price))}
                    </Typography>
                </Stack>
                )}
            </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={onClose} disabled={isLoading}>
                Cancelar
            </Button>
            <Button type="submit" variant="contained" disabled={isLoading}>
                {isLoading ? 'Guardando…' : 'Agendar cita'}
            </Button>
            </DialogActions>
        </form>
        </Dialog>
    );
}