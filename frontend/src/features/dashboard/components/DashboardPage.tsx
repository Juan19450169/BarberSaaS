'use client';

import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ContentCutIcon from '@mui/icons-material/ContentCut';
import PeopleIcon from '@mui/icons-material/People';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useMemo, useState, type ReactElement } from 'react';
import {
  useCompleteAppointmentMutation,
  useGetAppointmentsQuery,
} from '@/features/appointments/appointmentsApi';
import type { Appointment, AppointmentCommission } from '@/features/appointments/appointments.types';
import { formatMXN, mapAppointmentError } from '@/features/appointments/appointments.utils';
import { getClientDisplayName } from '@/features/clients/clients.types';
import { useGetClientsQuery } from '@/features/clients/clientsApi';
import {
  useGetBarbersQuery,
  useGetEmployeesQuery,
  useGetMyEmployeeQuery,
} from '@/features/employees/employeesApi';
import { useGetServicesQuery } from '@/features/services/servicesApi';
import { useAppSelector } from '@/store/hooks';
import { buildDashboardMetrics, getCurrentMonthRange } from '../dashboard.utils';
import { AppointmentsTrendCard } from './AppointmentsTrendCard';
import { BarberPerformanceCard } from './BarberPerformanceCard';
import { KpiCard } from './KpiCard';
import { RevenueChartCard } from './RevenueChartCard';
import { RevenueSplitCard } from './RevenueSplitCard';
import { TodayAgendaCard } from './TodayAgendaCard';
import { TopServicesCard } from './TopServicesCard';

export function DashboardPage(): ReactElement {
    const user = useAppSelector((state) => state.staffAuth.user);
    const role = user?.role;
    const isBarber = role === 'BARBER';
    const canListEmployees = role === 'OWNER' || role === 'ADMIN';

    const [commissionResult, setCommissionResult] = useState<AppointmentCommission | null>(null);
    const [commissionOpen, setCommissionOpen] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const monthRange = useMemo(() => getCurrentMonthRange(), []);

    const { data: employees } = useGetEmployeesQuery(undefined, { skip: !canListEmployees });
    const { data: barbers } = useGetBarbersQuery();
    const { data: services } = useGetServicesQuery();
    const { data: clients } = useGetClientsQuery();
    const { data: myEmployee } = useGetMyEmployeeQuery(undefined, { skip: !isBarber });

    const myBarberProfileId = myEmployee?.barberProfile?.id;

    const {
        data: appointments = [],
        isLoading,
        isError,
        error,
    } = useGetAppointmentsQuery(
        {
        barberProfileId: isBarber ? myBarberProfileId : undefined,
        from: monthRange.fromIso,
        to: monthRange.toIso,
        limit: 200,
        offset: 0,
        },
        { skip: isBarber && !myBarberProfileId },
    );

    const [completeAppointment, { isLoading: isCompleting }] = useCompleteAppointmentMutation();

    const clientNameById = useMemo(
        () =>
        new Map<string, string>(
            (clients ?? []).map((client) => [client.id, getClientDisplayName(client)]),
        ),
        [clients],
    );

    const barberNameById = useMemo(() => {
        const empById = new Map<string, string>();
        for (const emp of employees ?? []) {
        if (emp.fullName) {
            empById.set(emp.id, emp.fullName);
        }
        }
        const map = new Map<string, string>();
        for (const barber of barbers ?? []) {
        map.set(barber.id, empById.get(barber.userId) ?? `Barbero #${barber.id.slice(0, 6)}`);
        }
        return map;
    }, [employees, barbers]);

    const serviceNameById = useMemo(
        () => new Map<string, string>((services ?? []).map((s) => [s.id, s.name])),
        [services],
    );

    const metrics = useMemo(
        () =>
        buildDashboardMetrics({
            appointments,
            barbers: barbers ?? [],
            employees: employees ?? [],
            services: services ?? [],
            clients: clients ?? [],
        }),
        [appointments, barbers, employees, services, clients],
    );

    const handleComplete = async (appointment: Appointment): Promise<void> => {
        try {
        const result = await completeAppointment(appointment.id).unwrap();
        setCommissionResult(result.commission);
        setCommissionOpen(true);
        } catch (err: unknown) {
        setErrorMessage(mapAppointmentError(err));
        }
    };

    if (isLoading) {
        return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
        </Box>
        );
    }

    return (
        <Stack spacing={3}>
        <Stack
            direction="row"
            sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}
        >
            <Box>
            <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
                {isBarber ? 'Mi resumen' : 'Panel general'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
                Resumen operativo de {monthRange.monthLabel}
            </Typography>
            </Box>

            <Stack direction="row" spacing={1.5}>
            <Button component={Link} href="/clients" variant="outlined">
                + Cliente
            </Button>
            <Button component={Link} href="/appointments" variant="contained">
                Ir a Citas
            </Button>
            </Stack>
        </Stack>

        {isError && <Alert severity="error">{mapAppointmentError(error)}</Alert>}

        {/* Fila 1: 4 Tarjetas KPI */}
        <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
                title="Citas de hoy"
                value={String(metrics.kpis.todayTotalCount)}
                subtitle={`${metrics.kpis.todayCompletedCount} completadas · ${metrics.kpis.todayPendingCount} pendientes`}
                icon={<CalendarTodayIcon />}
                accentColor="#1E293B"
            />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
                title={isBarber ? 'Mis ingresos hoy' : 'Ingresos de hoy'}
                value={formatMXN(metrics.kpis.todayRevenue)}
                subtitle={`Mes: ${formatMXN(metrics.kpis.monthRevenue)}`}
                icon={<AttachMoneyIcon />}
                accentColor="#059669"
            />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
                title={isBarber ? 'Mis comisiones (mes)' : 'Comisiones del mes'}
                value={formatMXN(metrics.kpis.monthEstimatedCommission)}
                subtitle={`${metrics.kpis.monthCompletedCount} citas completadas en el mes`}
                icon={<ContentCutIcon />}
                accentColor="#D97706"
            />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard
                title="Clientes activos"
                value={String(metrics.kpis.activeClientsCount)}
                subtitle="Registrados en la barbería"
                icon={<PeopleIcon />}
                accentColor="#0F766E"
            />
            </Grid>
        </Grid>

        {/* Fila 2: Servicios Populares + Gráfica de Barras + Área & Dona */}
        <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 4 }}>
            <TopServicesCard rows={metrics.topServices} monthLabel={monthRange.monthLabel} />
            </Grid>

            <Grid size={{ xs: 12, lg: 4 }}>
            <RevenueChartCard
                series={metrics.dailySeries}
                monthRevenue={metrics.kpis.monthRevenue}
                peakDayLabel={metrics.peakDayLabel}
                monthLabel={monthRange.monthLabel}
            />
            </Grid>

            <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={2.5}>
                <AppointmentsTrendCard
                series={metrics.dailySeries}
                completedCount={metrics.kpis.monthCompletedCount}
                averageTicket={metrics.kpis.averageTicket}
                />
                <RevenueSplitCard
                slices={metrics.revenueSplit}
                totalRevenue={metrics.kpis.monthRevenue}
                netRevenue={metrics.kpis.monthNetRevenue}
                />
            </Stack>
            </Grid>
        </Grid>

        {/* Fila 3: Agenda de hoy + Rendimiento por barbero */}
        <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 7 }}>
            <TodayAgendaCard
                appointments={metrics.todayAppointments}
                clientNameById={clientNameById}
                barberNameById={barberNameById}
                serviceNameById={serviceNameById}
                isCompleting={isCompleting}
                onComplete={(appt) => void handleComplete(appt)}
            />
            </Grid>

            <Grid size={{ xs: 12, lg: 5 }}>
            <BarberPerformanceCard
                rows={metrics.barberPerformance}
                monthLabel={monthRange.monthLabel}
            />
            </Grid>
        </Grid>

        <Dialog open={commissionOpen} onClose={() => setCommissionOpen(false)}>
            <DialogTitle>Cita completada</DialogTitle>
            <DialogContent>
            <DialogContentText>
                {commissionResult
                ? `Comisión ganada: ${formatMXN(commissionResult.amount)} (${commissionResult.commissionRate}%)`
                : 'La cita se marcó como completada.'}
            </DialogContentText>
            </DialogContent>
            <DialogActions>
            <Button variant="contained" onClick={() => setCommissionOpen(false)}>
                Aceptar
            </Button>
            </DialogActions>
        </Dialog>

        <Snackbar
            open={errorMessage !== null}
            autoHideDuration={4000}
            onClose={() => setErrorMessage(null)}
        >
            <Alert severity="error" onClose={() => setErrorMessage(null)} variant="filled">
            {errorMessage ?? ''}
            </Alert>
        </Snackbar>
        </Stack>
    );
    }