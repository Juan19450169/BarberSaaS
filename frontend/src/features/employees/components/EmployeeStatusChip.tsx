'use client'

import type { ReactElement } from "react"
import { Chip, type ChipProps } from '@mui/material';
import type { EmployeeStatus } from "../employees.types";

const STATUS_CONFIG: Readonly<Record<EmployeeStatus, { label: string; color: ChipProps['color'] } >> ={
    ACTIVE: { label: 'Activo', color: 'success' },
    INACTIVE: { label: 'Inactivo', color: 'default' },
    SUSPENDED: { label: 'Suspendido', color: 'warning' },
    PENDING_VERIFICATION: { label: 'Pendiente', color: 'info' }
};

export interface EmployeeStatusChipProps {
    status: EmployeeStatus;
}

export function EmployeeStatusChip({ status }: EmployeeStatusChipProps): ReactElement{
    const config = STATUS_CONFIG[status];
    return (
        <Chip 
        size="small"
        label={config.label}
        color={config.color}
        variant={status === 'INACTIVE' ? 'outlined' : 'filled' }
        />
    )
}