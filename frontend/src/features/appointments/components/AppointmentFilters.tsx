'use client'

import  Button  from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import  Stack  from "@mui/material/Stack";
import  TextField  from "@mui/material/TextField";
import type { ReactElement } from 'react';
import { 
    APPOINTMENT_STATUSES,
    type AppointmentFiltersValue,
    type AppointmentStatus,
    type BarberOption
} from "../appointments.types";

const STATUS_LABELS: Readonly<Record<AppointmentStatus, string>> = {
    PENDING: 'Pendiente',
    CONFIRMED: 'Confirmada',
    COMPLETED:'Completada',
    CANCELLED: 'Cancelada'
}

interface AppointmentFiltersProps {
    value: AppointmentFiltersValue;
    onChange: (value: AppointmentFiltersValue) => void;
    onReset: () => void;
    barberOptions: BarberOption[];
    hideBarberFilter?: boolean;
}

function isAppointmentStatus(value: string): value is AppointmentStatus {
    return (APPOINTMENT_STATUSES as readonly string[]).includes(value);
}

export function AppointmentFilters({
    value,
    onChange,
    onReset,
    barberOptions,
    hideBarberFilter = false,
}: AppointmentFiltersProps): ReactElement{
    return(
        <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            sx={{ alignItems: { md: 'center' }, flexWrap: 'wrap' }}
        >
            <TextField
                select
                label='Estado'
                value={value.status}
                onChange={(event) => {
                    const next = event.target.value;
                    onChange({ ...value, status: isAppointmentStatus(next) ? next : '' });
                }}
                size="small"
                sx={{ minWidth: 180 }}
                slotProps={{
                    inputLabel: { shrink: true },
                    select: { displayEmpty: true }
                }}
            >
                <MenuItem value="">Todos</MenuItem>
                {APPOINTMENT_STATUSES.map((status) => (
                    <MenuItem key={status} value={status}>
                        {STATUS_LABELS[status]}
                    </MenuItem>
                ))}
            </TextField>

            {!hideBarberFilter && (
                <TextField
                    select 
                    label='Barbero'
                    value={value.barberProfileId}
                    onChange={(event) => onChange({ ...value, barberProfileId: event.target.value })}
                    size="small"
                    sx={{ minWidth: 220 }}
                    slotProps={{
                        inputLabel: { shrink: true },
                        select: { displayEmpty: true }
                    }}
                >
                    <MenuItem value="">Todos</MenuItem>
                    {barberOptions.map((barber) => (
                        <MenuItem key={barber.id} value={barber.id}>
                            {barber.label}
                        </MenuItem>
                    ))}
                </TextField>
            )}

            <TextField
                type="date"
                label="Desde"
                value={value.from}
                onChange={(event) => onChange({ ...value, from: event.target.value })}
                size="small"
                slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
                type="date"
                label="Hasta"
                value={value.to}
                onChange={(event) => onChange({ ...value, to: event.target.value })}
                size="small"
                slotProps={{ inputLabel: { shrink: true } }}
            />

            <Button variant="text" onClick={onReset}>
                Limpiar Filtros
            </Button>
        </Stack>
    )
}