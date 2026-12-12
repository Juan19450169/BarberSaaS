'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useMemo, useState, type ReactElement } from 'react';
import { getClientDisplayName, type Client } from '@/features/clients/clients.types';
import { useGetClientsQuery } from '@/features/clients/clientsApi';
import {
  useGetBarbersQuery,
  useGetEmployeesQuery,
  useGetMyEmployeeQuery,
} from '@/features/employees/employeesApi';
import { useGetServicesQuery } from '@/features/services/servicesApi';
import { useAppSelector } from '@/store/hooks';
import {
  useCancelAppointmentMutation,
  useCompleteAppointmentMutation,
  useGetAppointmentsQuery,
} from '../appointmentsApi';
import type {
  Appointment,
  AppointmentCommission,
  AppointmentFiltersValue,
  BarberOption,
} from '../appointments.types';
import {
  canCancelNow,
  formatDateTime,
  formatMXN,
  isCancellableStatus,
  isCompletableStatus,
  mapAppointmentError,
} from '../appointments.utils';
import { AppointmentFilters } from './AppointmentFilters';
import { AppointmentForm } from './AppointmentForm';
import { AppointmentStatusChip } from './AppointmentStatusChip';

const PAGE_SIZE = 50;

const EMPTY_FILTERS: AppointmentFiltersValue = {
  status: '',
  barberProfileId: '',
  from: '',
  to: '',
};

interface FeedbackState {
  message: string;
  severity: 'success' | 'error';
}

function startOfDayIso(date: string): string | undefined {
  if (!date) {
    return undefined;
  }
  return new Date(`${date}T00:00:00`).toISOString();
}

function endOfDayIso(date: string): string | undefined {
  if (!date) {
    return undefined;
  }
  return new Date(`${date}T23:59:59.999`).toISOString();
}

export function AppointmentsPage(): ReactElement {
  const user = useAppSelector((state) => state.staffAuth.user);
  const role = user?.role;
  const isBarber = role === 'BARBER';
  const canListEmployees = role === 'OWNER' || role === 'ADMIN';

  const [filters, setFilters] = useState<AppointmentFiltersValue>(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [commissionResult, setCommissionResult] = useState<AppointmentCommission | null>(null);
  const [commissionOpen, setCommissionOpen] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const { data: employees } = useGetEmployeesQuery(undefined, { skip: !canListEmployees });
  const { data: barbers } = useGetBarbersQuery();
  const { data: services } = useGetServicesQuery();
  const { data: clients } = useGetClientsQuery();
  const { data: myEmployee } = useGetMyEmployeeQuery(undefined, { skip: !isBarber });

  const myBarberProfileId = myEmployee?.barberProfile?.id;

  const [cancelAppointment, { isLoading: isCancelling }] = useCancelAppointmentMutation();
  const [completeAppointment, { isLoading: isCompleting }] = useCompleteAppointmentMutation();

  const clientsById = useMemo(
    () => new Map<string, Client>((clients ?? []).map((c): [string, Client] => [c.id, c])),
    [clients],
  );

  const renderClientCell = (clientId: string): ReactElement => {
    const client = clientsById.get(clientId);
    if (!client) {
      return <Typography variant="body2">{`Cliente #${clientId.slice(0, 6)}`}</Typography>;
    }
    return (
      <Stack>
        <Typography variant="body2">{getClientDisplayName(client)}</Typography>
        <Typography variant="caption" color="text.secondary">
          {client.email}
        </Typography>
      </Stack>
    );
  };

  const barberLabelById = useMemo(() => {
    const nameByUserId = new Map<string, string>();
    for (const employee of employees ?? []) {
      if (employee.fullName) {
        nameByUserId.set(employee.id, employee.fullName);
      }
    }
    const map = new Map<string, string>();
    for (const barber of barbers ?? []) {
      map.set(
        barber.id,
        nameByUserId.get(barber.userId) ?? `Barbero #${barber.id.slice(0, 6)}`,
      );
    }
    return map;
  }, [employees, barbers]);

  const barberOptions = useMemo<BarberOption[]>(
    () =>
      (barbers ?? [])
        .filter((barber) => barber.isActive)
        .map((barber) => ({
          id: barber.id,
          label: barberLabelById.get(barber.id) ?? `Barbero #${barber.id.slice(0, 6)}`,
        })),
    [barbers, barberLabelById],
  );

  const serviceList = useMemo(() => services ?? [], [services]);
  const serviceNameById = useMemo(
    () => new Map(serviceList.map((service) => [service.id, service.name])),
    [serviceList],
  );

  const {
    data: appointments = [],
    isLoading,
    isFetching,
    isError,
    error,
  } = useGetAppointmentsQuery(
    {
      status: filters.status === '' ? undefined : filters.status,
      barberProfileId: isBarber ? myBarberProfileId : filters.barberProfileId,
      from: startOfDayIso(filters.from),
      to: endOfDayIso(filters.to),
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    },
    { skip: isBarber && !myBarberProfileId },
  );

  const handleFiltersChange = (next: AppointmentFiltersValue): void => {
    setFilters(next);
    setPage(0);
  };

  const handleConfirmCancel = async (): Promise<void> => {
    if (!cancelTarget) {
      return;
    }
    try {
      await cancelAppointment(cancelTarget.id).unwrap();
      setFeedback({ message: 'Cita cancelada', severity: 'success' });
    } catch (err: unknown) {
      setFeedback({ message: mapAppointmentError(err), severity: 'error' });
    } finally {
      setCancelTarget(null);
    }
  };

  const handleComplete = async (appointment: Appointment): Promise<void> => {
    try {
      const result = await completeAppointment(appointment.id).unwrap();
      setCommissionResult(result.commission);
      setCommissionOpen(true);
    } catch (err: unknown) {
      setFeedback({ message: mapAppointmentError(err), severity: 'error' });
    }
  };

  const hasNextPage = appointments.length === PAGE_SIZE;

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}
      >
        <Typography variant="h5" component="h1">
          Citas
        </Typography>
        <Button variant="contained" onClick={() => setFormOpen(true)}>
          + Nueva cita
        </Button>
      </Stack>

      <Paper sx={{ p: 2 }}>
        <AppointmentFilters
          value={filters}
          onChange={handleFiltersChange}
          onReset={() => handleFiltersChange(EMPTY_FILTERS)}
          barberOptions={barberOptions}
          hideBarberFilter={isBarber}
        />
      </Paper>

      {isError && <Alert severity="error">{mapAppointmentError(error)}</Alert>}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Fecha y hora</TableCell>
              <TableCell>Cliente</TableCell>
              <TableCell>Barbero</TableCell>
              <TableCell>Servicio</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                    <CircularProgress size={28} />
                  </Box>
                </TableCell>
              </TableRow>
            ) : appointments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <Typography align="center" color="text.secondary" sx={{ py: 3 }}>
                    No hay citas para mostrar
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              appointments.map((appointment) => {
                const cancellable = isCancellableStatus(appointment.status);
                const cancelEnabled = canCancelNow(appointment.status, appointment.scheduledAt);
                return (
                  <TableRow key={appointment.id} hover>
                    <TableCell>{formatDateTime(appointment.scheduledAt)}</TableCell>
                    <TableCell>{renderClientCell(appointment.clientId)}</TableCell>
                    <TableCell>
                      {barberLabelById.get(appointment.barberProfileId) ??
                        `Barbero #${appointment.barberProfileId.slice(0, 6)}`}
                    </TableCell>
                    <TableCell>
                      {serviceNameById.get(appointment.serviceId) ??
                        `Servicio #${appointment.serviceId.slice(0, 6)}`}
                    </TableCell>
                    <TableCell align="right">{formatMXN(Number(appointment.totalPrice))}</TableCell>
                    <TableCell>
                      <AppointmentStatusChip status={appointment.status} />
                    </TableCell>
                    <TableCell align="right">
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ justifyContent: 'flex-end', alignItems: 'center' }}
                      >
                        {isCompletableStatus(appointment.status) && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            disabled={isCompleting}
                            onClick={() => void handleComplete(appointment)}
                          >
                            Completar
                          </Button>
                        )}
                        {cancellable &&
                          (cancelEnabled ? (
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              onClick={() => setCancelTarget(appointment)}
                            >
                              Cancelar
                            </Button>
                          ) : (
                            <Tooltip title="Solo se puede cancelar con al menos 1 hora de anticipación">
                              <span>
                                <Button size="small" variant="outlined" color="error" disabled>
                                  Cancelar
                                </Button>
                              </span>
                            </Tooltip>
                          ))}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Stack
        direction="row"
        spacing={2}
        sx={{ justifyContent: 'flex-end', alignItems: 'center' }}
      >
        <Typography variant="body2" color="text.secondary">
          Página {page + 1}
        </Typography>
        <Button
          variant="outlined"
          disabled={page === 0 || isFetching}
          onClick={() => setPage((current) => Math.max(0, current - 1))}
        >
          Anterior
        </Button>
        <Button
          variant="outlined"
          disabled={!hasNextPage || isFetching}
          onClick={() => setPage((current) => current + 1)}
        >
          Siguiente
        </Button>
      </Stack>

      <AppointmentForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onCreated={() => setFeedback({ message: 'Cita agendada', severity: 'success' })}
        barberOptions={barberOptions}
        services={serviceList}
        defaultBarberProfileId={isBarber ? myBarberProfileId : undefined}
      />

      <Dialog
        open={cancelTarget !== null}
        onClose={isCancelling ? undefined : () => setCancelTarget(null)}
      >
        <DialogTitle>Cancelar cita</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {cancelTarget
              ? `¿Cancelar la cita del ${formatDateTime(cancelTarget.scheduledAt)}? Se liberará la franja horaria.`
              : ''}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelTarget(null)} disabled={isCancelling}>
            Volver
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => void handleConfirmCancel()}
            disabled={isCancelling}
          >
            Cancelar cita
          </Button>
        </DialogActions>
      </Dialog>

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
        open={feedback !== null}
        autoHideDuration={4000}
        onClose={() => setFeedback(null)}
      >
        <Alert
          severity={feedback?.severity ?? 'success'}
          onClose={() => setFeedback(null)}
          variant="filled"
        >
          {feedback?.message ?? ''}
        </Alert>
      </Snackbar>
    </Stack>
  );
}