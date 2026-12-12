'use client'

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Stack,
    TextField,
} from '@mui/material';
import {
    useCreateServiceMutation,
    useUpdateServiceMutation,
} from '@/features/services/servicesApi';
import { parseApiError } from '@/lib/redux/baseQuery'; 
import type {
    CreateServiceDto,
    Service,
} from '@/features/services/services.types';

const serviceFormSchema = z.object({
    name: z.string().trim().min(2, 'El nombre debe tener al menos dos caracteres'),
    description: z.string().trim().optional(),
    durationMinutes: 
    z.number({ message: 'Ingresa un numero valido'})
    .int('Debe ser un número entero')
    .positive('Debe ser mayor a 0'),
    price:
    z.number({ message: 'Ingresa un monto válido'})
    .positive('Debe ser mayor a 0')
});

type ServiceFormValues = z.infer<typeof serviceFormSchema>;

const EMPTY_VALUES: ServiceFormValues = {
    name: '',
    description: '',
    durationMinutes: Number.NaN,
    price: Number.NaN
};

const toFormValues = (service: Service | null | undefined): ServiceFormValues =>
    service
? {
        name: service.name,
        description: service.description ?? '',
        durationMinutes: service.durationMinutes,
        price: service.price,
    }
    : EMPTY_VALUES;

    const toNumberValue = (value: number): number | string =>
    Number.isNaN(value) ? '' : value;

    const parseNumberInput = (raw: string): number => (raw === '' ? Number.NaN : Number(raw));

    interface ServiceFormProps {
        open: boolean;
        initialData: Service | null;
        onClose: () => void;
        onSuccess: (message: string) => void;
    }

export function ServiceForm({ open, initialData, onClose, onSuccess }: ServiceFormProps) {
    const [serverError, setServerError] = useState<string | null>(null);
    const [createService, { isLoading: isCreating }] = useCreateServiceMutation();
    const [updateService, { isLoading: isUpdating }] = useUpdateServiceMutation();
    const isSubmitting = isCreating || isUpdating;

    const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
    } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: EMPTY_VALUES,
    });

    useEffect(() => {
        reset(open ? toFormValues(initialData) : EMPTY_VALUES);
        setServerError(null);
    }, [open, initialData, reset ]);

    const onSubmit = async (values: ServiceFormValues): Promise<void> => {
    setServerError(null);
    const description = values.description ?? '';

    try {
        if (initialData) {
        await updateService({
            id: initialData.id,
            body: {
            name: values.name,
            description,
            durationMinutes: values.durationMinutes,
            price: values.price,
            },
        }).unwrap();
        onSuccess('Servicio actualizado');
        } else {
        const body: CreateServiceDto = {
            name: values.name,
            durationMinutes: values.durationMinutes,
            price: values.price,
            ...(description ? { description } : {}),
        };
        await createService(body).unwrap();
        onSuccess('Servicio creado');
        }
        onClose();
    } catch (error: unknown) {
      // 2. Extracción del mensaje con fallback visual si parseApiError devuelve undefined
        const parsed = parseApiError(error);
        setServerError(parsed?.message ?? 'Ocurrió un error al procesar la solicitud');
    }
};

return (
    <Dialog
        open={open}
        onClose={isSubmitting ? undefined : onClose}
        fullWidth
        maxWidth="sm"
        aria-labelledby="service-form-title"
    >
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle id="service-form-title">
            {initialData ? 'Editar servicio' : 'Nuevo servicio'}
        </DialogTitle>
        <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <Controller
                name="name"
                control={control}
                render={({ field }) => (
                <TextField
                    {...field}
                    label="Nombre"
                    required
                    autoFocus
                    error={Boolean(errors.name)}
                    helperText={errors.name?.message}
                />
                )}
            />
            <Controller
                name="description"
                control={control}
                render={({ field }) => (
                <TextField
                    name={field.name}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    inputRef={field.ref}
                    label="Descripción"
                    multiline
                    minRows={2}
                    error={Boolean(errors.description)}
                    helperText={errors.description?.message}
                />
                )}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <Controller
                name="durationMinutes"
                control={control}
                render={({ field }) => (
                    <TextField
                    name={field.name}
                    type="number"
                    label="Duración (minutos)"
                    required
                    fullWidth
                    value={toNumberValue(field.value)}
                    onChange={(event) => field.onChange(parseNumberInput(event.target.value))}
                    onBlur={field.onBlur}
                    inputRef={field.ref}
                    slotProps={{
                    htmlInput: { min: 1, step: 1 }
                    }}
                    error={Boolean(errors.durationMinutes)}
                    helperText={errors.durationMinutes?.message}
                    />
                )}
                />
                <Controller
                name="price"
                control={control}
                render={({ field }) => (
                    <TextField
                    name={field.name}
                    type="number"
                    label="Precio (MXN)"
                    required
                    fullWidth
                    value={toNumberValue(field.value)}
                    onChange={(event) => field.onChange(parseNumberInput(event.target.value))}
                    onBlur={field.onBlur}
                    inputRef={field.ref}
                    slotProps={{
                    htmlInput: { min: 0.01, step: 0.01 }
                    }}
                    error={Boolean(errors.price)}
                    helperText={errors.price?.message}
                    />
                )}
                />
            </Stack>
            </Stack>
        </DialogContent>
        <DialogActions>
            <Button onClick={onClose} disabled={isSubmitting}>
            Cancelar
            </Button>
            <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : 'Guardar'}
            </Button>
        </DialogActions>
        </form>
    </Dialog>
    );
}    