'use client';

import { useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Paper,
    Snackbar,
    Stack,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import { useAppSelector } from '@/store/hooks';
import { ServiceForm } from '@/features/services/ServiceForm';
import {
    useGetServicesQuery,
    useToggleServiceStateMutation,
} from '@/features/services/servicesApi';
import { parseApiError } from '../../lib/redux/baseQuery';
import type { Service } from '@/features/services/services.types';



const currencyFormatter = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
});

interface FeedbackState {
    message: string;
    severity: 'success' | 'error';
}

export function ServicesPage() {
    const role = useAppSelector((state) => state.staffAuth.user?.role);
    const isReceptionist = role === 'RECEPTIONIST';
    const canManage = role === 'OWNER' || role === 'ADMIN';

    const { data: services, isLoading, isError, error, refetch } = useGetServicesQuery();
    const [toggleServiceState] = useToggleServiceStateMutation();

    const [formOpen, setFormOpen] = useState<boolean>(false);
    const [selected, setSelected] = useState<Service | null>(null);
    const [togglingId, setTogglingId] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<FeedbackState | null>(null);

    const openCreate = (): void => {
        setSelected(null);
        setFormOpen(true);
    }

    const openEdit = (services: Service): void => {
        setSelected(services);
        setFormOpen(true);
    }

    const handleToggle = async (service: Service): Promise<void> => {
        setTogglingId(service.id);
        try {
            await toggleServiceState({ id: service.id, isActive: !service.isActive }).unwrap();
            setFeedback({
                message: service.isActive ? 'Servicio desactivado' : 'Servicio activado',
                severity: 'success'
            })
        } catch (error: unknown) {
            const parsed = parseApiError(error);
            setFeedback({ message: parsed?.message?? 'No se puede cambiar el estado del serrvicio',
                            severity: 'error'});
        } finally{
            setTogglingId(null);
        }
    };

    return (
        <Box component='section' aria-labelledby='services-title'>
            <Stack
            direction='row'
            sx={{ justifyContent:'space-between', 
                alingItems:'center', 
                mb: 2,
            }}
            >
                <Typography id='services-title' variant='h5' component='h1'>
                    Servicios
                </Typography>
                {!isReceptionist && canManage && (
                    <Button variant='contained' startIcon={<AddIcon />} onClick={openCreate}>
                        Nuevo Servicio
                    </Button>
                )}
            </Stack>

            {isLoading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6}}>
                    <CircularProgress aria-label='Cargando Servicios'/>
                </Box>
            )}

            {isError && (
                <Alert
                severity='error'
                action={
                    <Button color='inherit' size='small' onClick={() => void refetch()}>
                            Reintentar
                    </Button>
                }
                    >
                    {parseApiError(error)?.message ?? 'Error al cargar los servicios'}

                </Alert>
            )}

            {services && (
                <TableContainer component={Paper} variant='outlined'>
                    <Table aria-label='Catálogo de Servicios'>
                        <TableHead>
                            <TableRow>
                                <TableCell>Servicios</TableCell>
                                <TableCell>Duración</TableCell>
                                <TableCell>Precio</TableCell>
                                <TableCell>Estado</TableCell>
                                {canManage && <TableCell align='right'>Acciones</TableCell>}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {services.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={canManage ? 5 : 4} align='center'>
                                        No hay Servicios registrados
                                    </TableCell>
                                </TableRow>
                            )}

                            {services.map((service) => (
                                <TableRow key={service.id} hover>
                                    <TableCell>
                                        <Typography variant='body2' sx={{ fontWeight: 600 }}>
                                            {service.name}
                                        </Typography>

                                        {service.description && (
                                            <Typography variant='caption' color='text.secondary'>
                                                {service.description}
                                            </Typography>
                                        )};


                                    </TableCell>
                                    <TableCell>
                                        {(service as any).durationMinutes ?? (service as any).durationMin ?? 0} min
                                        </TableCell>
                                    <TableCell>{currencyFormatter.format(service.price)}</TableCell>
                                    <TableCell>
                                        <Chip 
                                        size='small'
                                        color={service.isActive ? 'success' : 'default'}
                                        label= {service.isActive ? 'Activo' : 'Inactivo'} 
                                        />

                                    </TableCell>

                                    {canManage && (
                                        <TableCell align='right'>
                                            <Stack direction='row' spacing={1} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                                                <Switch 
                                                checked={service.isActive}
                                                disabled={togglingId === service.id}
                                                onChange={() => void handleToggle(service)}
                                                slotProps={{
                                                    input: {
                                                    'aria-label': `${service.isActive ? 'Desactivar' : 'Activar'} ${service.name}`,
                                                        },
                                                    }}
                                                />

                                                <Button
                                                size='small'
                                                startIcon={<EditIcon />}
                                                onClick={() => openEdit(service)}
                                                aria-label={`Editar ${service.name}`}
                                                >
                                                    Editar
                                                </Button>
                                            </Stack>
                                        </TableCell>
                                    )}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {canManage && (
                <ServiceForm
                open={formOpen}
                initialData={selected}
                onClose={()=> setFormOpen(false)}
                onSuccess={(message) => setFeedback({ message, severity: 'success'})}
                />
            )}

            <Snackbar
            open={feedback !== null}
            autoHideDuration={4000}
            onClose={() => setFeedback(null)}
            >
                {feedback ? (
                    <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>
                        {feedback.message}
                    </Alert>
                ) : undefined }
            </Snackbar>
        </Box>
    )
}