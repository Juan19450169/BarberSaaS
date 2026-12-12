'use client'

import { useState, type ReactElement } from "react";
import { 
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Tooltip
} from "@mui/material";
import type { Employee, ManageableEmployeeStatus } from '@/features/employees/employees.types';


export interface EmployeeStatusActionProps {
    employee: Employee;
    currentUserId: string | null;
    canManageRole: boolean;
    isBusy: boolean;
    onChangeStatus: (employee: Employee, status: ManageableEmployeeStatus) => Promise<void>;
}

const getDisabledReason = (
    employee: Employee,
    currentUserId:string | null,
    canManageRole: boolean, 
): string | null => {
    if(employee.id === currentUserId)
        return ' No puedes cambiar tu propio estado';
    if(!canManageRole)
        return 'No tienes permisos para gestionar este Rol'
    //SUSPENDED / PENDING_VERIFICATION no se alternan desde esta accion
    if(employee.status !== 'ACTIVE' && employee.status !== 'INACTIVE'){
        return 'Este estado no se puede modificar desde aquí'
    }
    return null;
}

export function EmployeeStatusAction({
    employee,
    currentUserId,
    canManageRole,
    isBusy, 
    onChangeStatus,
}: EmployeeStatusActionProps): ReactElement {
    const [ confirmOpen, setConfirmOpen ] = useState<boolean>(false);

    const disabledReason = getDisabledReason(employee, currentUserId, canManageRole);
    const isActive = employee.status === 'ACTIVE';
    const displayName = employee.fullName ?? employee.email;

    const handleClick = (): void => {
        if(isActive) {
            setConfirmOpen(true);
            return;
        }
        void onChangeStatus(employee, 'ACTIVE');
    }

    const handleConfirm = async (): Promise<void> => {
        try {
            await onChangeStatus(employee, 'INACTIVE');
        } finally {
            setConfirmOpen(false);
        }
    };

    return (
        <>
        <Tooltip title={disabledReason ?? ''} disableHoverListener={disabledReason === null}>
            <span>
                <Button 
                    size='small'
                    variant="outlined"
                    color={isActive ? 'error' : 'success'}
                    disabled={disabledReason !== null || isBusy}
                    onClick={handleClick}
                    >
                        {isActive ? 'Desactivar' : 'Activar'}
                    </Button>
            </span>
        </Tooltip>

        <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth='xs' fullWidth>
            <DialogTitle sx={{ fontWeight: 600 }}>Desactivar Empleado</DialogTitle>
            <DialogContent>
                <DialogContentText>
                    {`¿Desactivar a ${displayName}? No podra iniciar sesión`}
                    {employee.role === 'BARBER' ? ' y dejara de estar disponible para nuevas citas.' : '.'}

                </DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button onClick={() => setConfirmOpen(false)} disabled={isBusy}>
                    Cancelar
                </Button>
                <Button color='error' variant='contained' onClick={() => void handleConfirm()}>
                    Desactivar
                </Button>
            </DialogActions>
        </Dialog>
        </>
    )
}