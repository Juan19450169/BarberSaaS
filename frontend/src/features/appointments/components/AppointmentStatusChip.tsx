'use client'

import Chip from '@mui/material/Chip';
import type { ChipProps } from '@mui/material/Chip';
import type { ReactElement } from 'react';
import type { AppointmentStatus } from '../appointments.types';

interface StatusConfig {
    label: string;
    color: ChipProps['color'];
}

const STATUS_CONFIG: Readonly<Record<AppointmentStatus, StatusConfig>> = {
    PENDING: { label: 'Pendiente', color: 'warning' },
    CONFIRMED: { label: 'Confirmada', color: 'info' },
    COMPLETED: { label: 'Completada', color: 'success' },
    CANCELLED: { label: 'Cancelada', color: 'default' }
}

interface AppointmentStatusChipProps {
    status: AppointmentStatus;
    size?: ChipProps['size'];
}

export function AppointmentStatusChip({
    status,
    size = 'small',
}: AppointmentStatusChipProps): ReactElement {
    const config = STATUS_CONFIG[status];
    return <Chip label = {config.label} color={config.color} size={size} variant='filled' />
}