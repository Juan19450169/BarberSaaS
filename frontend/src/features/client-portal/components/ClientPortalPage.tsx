    'use client';

    import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
    import ContentCutIcon from '@mui/icons-material/ContentCut';
    import LogoutIcon from '@mui/icons-material/Logout';
    import Alert from '@mui/material/Alert';
    import AppBar from '@mui/material/AppBar';
    import Box from '@mui/material/Box';
    import Button from '@mui/material/Button';
    import CircularProgress from '@mui/material/CircularProgress';
    import Container from '@mui/material/Container';
    import Dialog from '@mui/material/Dialog';
    import DialogActions from '@mui/material/DialogActions';
    import DialogContent from '@mui/material/DialogContent';
    import DialogContentText from '@mui/material/DialogContentText';
    import DialogTitle from '@mui/material/DialogTitle';
    import Divider from '@mui/material/Divider';
    import Grid from '@mui/material/Grid';
    import MenuItem from '@mui/material/MenuItem';
    import Paper from '@mui/material/Paper';
    import Snackbar from '@mui/material/Snackbar';
    import Stack from '@mui/material/Stack';
    import TextField from '@mui/material/TextField';
    import Toolbar from '@mui/material/Toolbar';
    import Typography from '@mui/material/Typography';
    import { useRouter } from 'next/navigation';
    import { useMemo, useRef, useState, type FormEvent, type ReactElement } from 'react';
    import {
    useCancelAppointmentMutation,
    useCreateAppointmentMutation,
    useGetAppointmentsQuery,
    } from '@/features/appointments/appointmentsApi';
    import type { Appointment } from '@/features/appointments/appointments.types';
    import {
    formatMXN,
    isCancellableStatus,
    mapAppointmentError,
    } from '@/features/appointments/appointments.utils';
    import { AppointmentStatusChip } from '@/features/appointments/components/AppointmentStatusChip';
    import { logout, readLastTenantId } from '@/features/auth/staffAuthSlice';
    import { useGetBarbersQuery } from '@/features/employees/employeesApi';
    import { useGetServicesQuery } from '@/features/services/servicesApi';
    import { staffApi } from '@/lib/redux/staffApi';
    import { useAppDispatch, useAppSelector } from '@/store/hooks';
    import { BarberShowcaseCard } from './BarberShowcaseCard';

    function getDefaultDateTimeLocal(): string {
    const now = new Date();
    now.setHours(now.getHours() + 2, 0, 0, 0);
    const offset = now.getTimezoneOffset() * 60_000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
    }

    function formatDateTime(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
        return isoDate;
    }
    return date.toLocaleString('es-MX', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
    }

    export function ClientPortalPage(): ReactElement {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const user = useAppSelector((state) => state.staffAuth.user);
    const tenantId = useAppSelector((state) => state.staffAuth.tenantId);

    const bookingFormRef = useRef<HTMLDivElement | null>(null);

    const [selectedBarberId, setSelectedBarberId] = useState<string>('');
    const [selectedServiceId, setSelectedServiceId] = useState<string>('');
    const [scheduledAtLocal, setScheduledAtLocal] = useState<string>(() =>
        getDefaultDateTimeLocal(),
    );
    
    const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
    const [toast, setToast] = useState<{ message: string; severity: 'success' | 'error' } | null>(
        null,
    );

    const { data: barbers = [], isLoading: loadingBarbers } = useGetBarbersQuery();
    const { data: services = [], isLoading: loadingServices } = useGetServicesQuery();
    const { data: allAppointments = [], isLoading: loadingAppointments } = useGetAppointmentsQuery({
        limit: 200,
        offset: 0,
    });

    const [createAppointment, { isLoading: isCreating }] = useCreateAppointmentMutation();
    const [cancelAppointment, { isLoading: isCancelling }] = useCancelAppointmentMutation();

    const activeBarbers = useMemo(() => barbers.filter((b) => b.isActive), [barbers]);
    const activeServices = useMemo(() => services.filter((s) => s.isActive), [services]);

    const barberNameById = useMemo(() => {
        const map = new Map<string, string>();
        activeBarbers.forEach((b, index) => {
        const displayName = b.fullName?.trim() || `Barbero #${index + 1}`;
        map.set(b.id, displayName);
        });
        return map;
    }, [activeBarbers]);

    const serviceById = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);

    const myAppointments = useMemo(() => {
        if (!user?.id) return [];
        return allAppointments
        .filter((appt) => appt.clientId === user.id)
        .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
    }, [allAppointments, user?.id]);

    const selectedService = serviceById.get(selectedServiceId);

    const handleChooseBarber = (barberId: string): void => {
        setSelectedBarberId(barberId);
        bookingFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const handleBookSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();
        if (!user?.id || !selectedBarberId || !selectedServiceId || !scheduledAtLocal) {
        setToast({
            message: 'Selecciona un barbero, un servicio y una fecha válida.',
            severity: 'error',
        });
        return;
        }

        try {
        await createAppointment({
        clientId: user.id,
        barberProfileId: selectedBarberId,
        serviceId: selectedServiceId,
        scheduledAt: new Date(scheduledAtLocal).toISOString(),
        }).unwrap();

        setToast({
            message: '¡Tu cita ha sido reservada con éxito!',
            severity: 'success',
        });
        } catch (err: unknown) {
        setToast({
            message: mapAppointmentError(err),
            severity: 'error',
        });
        }
    };

    const handleConfirmCancel = async (): Promise<void> => {
        if (!cancelTarget) return;
        try {
        await cancelAppointment(cancelTarget.id).unwrap();
        setCancelTarget(null);
        setToast({ message: 'Cita cancelada correctamente.', severity: 'success' });
        } catch (err: unknown) {
        setToast({ message: mapAppointmentError(err), severity: 'error' });
        }
    };

    const handleLogout = (): void => {
        const loginTenantId = tenantId ?? readLastTenantId();
        dispatch(logout());
        dispatch(staffApi.util.resetApiState());
        if (loginTenantId) {
        router.replace(`/login/${loginTenantId}`);
        }
    };

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#F8FAFC' }}>
        <AppBar position="sticky" sx={{ bgcolor: '#182230' }}>
            <Toolbar sx={{ justifyContent: 'space-between' }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <ContentCutIcon sx={{ color: '#F59E0B' }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Barber SaaS · Portal de Clientes
                </Typography>
            </Stack>

            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>
                Hola, <strong>{user?.fullName || user?.email || 'Cliente'}</strong>
                </Typography>
                <Button color="inherit" size="small" startIcon={<LogoutIcon />} onClick={handleLogout}>
                Salir
                </Button>
            </Stack>
            </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Stack spacing={4}>
            <Box>
                <Typography variant="h4" component="h1" sx={{ fontWeight: 700, color: '#1E293B' }}>
                Reserva tu próximo corte
                </Typography>
                <Typography variant="body1" color="text.secondary">
                Conoce las especialidades de nuestros barberos, elige tu servicio y agenda en segundos.
                </Typography>
            </Box>

            <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, color: '#1E293B' }}>
                Nuestros Barberos y Especialidades
                </Typography>

                {loadingBarbers ? (
                <CircularProgress size={28} />
                ) : activeBarbers.length === 0 ? (
                <Alert severity="info">Aún no hay barberos disponibles en esta barbería.</Alert>
                ) : (
                <Grid container spacing={2.5}>
                    {activeBarbers.map((barber) => (
                    <Grid key={barber.id} size={{ xs: 12, sm: 6, md: 4 }}>
                        <BarberShowcaseCard
                        barber={barber}
                        barberName={barberNameById.get(barber.id) ?? 'Barbero'}
                        isSelected={selectedBarberId === barber.id}
                        onSelectBarber={handleChooseBarber}
                        />
                    </Grid>
                    ))}
                </Grid>
                )}
            </Box>

            <Grid container spacing={3} ref={bookingFormRef}>
                <Grid size={{ xs: 12, md: 5 }}>
                <Paper sx={{ p: 3 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
                    <CalendarMonthIcon sx={{ color: '#D97706' }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        Agendar nueva cita
                    </Typography>
                    </Stack>

                    <Box component="form" onSubmit={(e) => void handleBookSubmit(e)}>
                    <Stack spacing={2.25}>
                        <TextField
                        select
                        required
                        fullWidth
                        label="Barbero"
                        value={selectedBarberId}
                        onChange={(e) => setSelectedBarberId(e.target.value)}
                        disabled={loadingBarbers}
                        >
                        {activeBarbers.map((barber) => (
                            <MenuItem key={barber.id} value={barber.id}>
                            {barberNameById.get(barber.id) ?? 'Barbero'}
                            </MenuItem>
                        ))}
                        </TextField>

                        <TextField
                        select
                        required
                        fullWidth
                        label="Servicio"
                        value={selectedServiceId}
                        onChange={(e) => setSelectedServiceId(e.target.value)}
                        disabled={loadingServices}
                        >
                        {activeServices.map((svc) => (
                            <MenuItem key={svc.id} value={svc.id}>
                            {svc.name} — {formatMXN(Number(svc.price))} ({svc.durationMinutes} min)
                            </MenuItem>
                        ))}
                        </TextField>

                        <TextField
                        required
                        fullWidth
                        type="datetime-local"
                        label="Fecha y hora"
                        value={scheduledAtLocal}
                        onChange={(e) => setScheduledAtLocal(e.target.value)}
                        slotProps={{ inputLabel: { shrink: true } }}
                        />


                        {selectedService && (
                        <Box
                            sx={{
                            p: 1.5,
                            borderRadius: 1.5,
                            bgcolor: '#FEF3C7',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            }}
                        >
                            <Typography variant="body2" sx={{ color: '#92400E', fontWeight: 600 }}>
                            Total estimado ({selectedService.durationMinutes} min)
                            </Typography>
                            <Typography variant="subtitle1" sx={{ color: '#92400E', fontWeight: 700 }}>
                            {formatMXN(Number(selectedService.price))}
                            </Typography>
                        </Box>
                        )}

                        <Button
                        type="submit"
                        variant="contained"
                        size="large"
                        disabled={isCreating}
                        sx={{ bgcolor: '#1E293B', '&:hover': { bgcolor: '#0F172A' } }}
                        >
                        {isCreating ? 'Reservando...' : 'Confirmar reserva'}
                        </Button>
                    </Stack>
                    </Box>
                </Paper>
                </Grid>

                <Grid size={{ xs: 12, md: 7 }}>
                <Paper sx={{ p: 3, height: '100%' }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                    Mis citas
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                    Historial y próximas reservas registradas con tu cuenta
                    </Typography>

                    {loadingAppointments ? (
                    <Box sx={{ py: 4, textAlign: 'center' }}>
                        <CircularProgress size={28} />
                    </Box>
                    ) : myAppointments.length === 0 ? (
                    <Box sx={{ py: 6, textAlign: 'center' }}>
                        <Typography variant="body2" color="text.secondary">
                        Aún no tienes citas reservadas. ¡Elige un barbero y agenda la primera!
                        </Typography>
                    </Box>
                    ) : (
                    <Stack divider={<Divider flexItem />} spacing={2}>
                        {myAppointments.map((appt) => {
                        const svc = serviceById.get(appt.serviceId);
                        return (
                            <Stack
                            key={appt.id}
                            direction={{ xs: 'column', sm: 'row' }}
                            spacing={1.5}
                            sx={{
                                justifyContent: 'space-between',
                                alignItems: { xs: 'flex-start', sm: 'center' },
                            }}
                            >
                            <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                {svc?.name ?? 'Servicio'} · {formatMXN(Number(appt.totalPrice))}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                Con <strong>{barberNameById.get(appt.barberProfileId) ?? 'Barbero'}</strong>{' '}
                                · {formatDateTime(appt.scheduledAt)}
                                </Typography>
                            </Box>

                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                <AppointmentStatusChip status={appt.status} />
                                {isCancellableStatus(appt.status) && (
                                <Button
                                    size="small"
                                    color="error"
                                    variant="outlined"
                                    onClick={() => setCancelTarget(appt)}
                                >
                                    Cancelar
                                </Button>
                                )}
                            </Stack>
                            </Stack>
                        );
                        })}
                    </Stack>
                    )}
                </Paper>
                </Grid>
            </Grid>
            </Stack>
        </Container>

        <Dialog open={cancelTarget !== null} onClose={() => setCancelTarget(null)}>
            <DialogTitle>Cancelar cita</DialogTitle>
            <DialogContent>
            <DialogContentText>
                ¿Seguro que deseas cancelar esta cita? El horario quedará disponible nuevamente.
            </DialogContentText>
            </DialogContent>
            <DialogActions>
            <Button onClick={() => setCancelTarget(null)}>Volver</Button>
            <Button
                color="error"
                variant="contained"
                disabled={isCancelling}
                onClick={() => void handleConfirmCancel()}
            >
                Sí, cancelar
            </Button>
            </DialogActions>
        </Dialog>

        <Snackbar open={toast !== null} autoHideDuration={4000} onClose={() => setToast(null)}>
            <Alert severity={toast?.severity ?? 'info'} variant="filled" onClose={() => setToast(null)}>
            {toast?.message ?? ''}
            </Alert>
        </Snackbar>
        </Box>
    );
    }