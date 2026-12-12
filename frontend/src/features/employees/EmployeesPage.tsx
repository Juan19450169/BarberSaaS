'use client';

import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ScheduleIcon from '@mui/icons-material/Schedule';
import { useAppSelector } from '@/store/hooks';
import { EmployeeForm } from '@/features/employees/EmployeeForm';
import { ScheduleEditor } from '@/features/employees/ScheduleEditor';
import {
  useGetBarbersQuery,
  useGetEmployeesQuery,
  useGetMyEmployeeQuery,
  useUpdateEmployeeStatusMutation
} from '@/features/employees/employeesApi';
import {
  ROLE_LABELS,
  getCreatableRoles,
  type BarberProfile,
  type Employee,
  type ManageableEmployeeStatus
} from '@/features/employees/employees.types';
import { EmployeeStatusAction } from './components/EmployeeStatusAction';
import { EmployeeStatusChip } from './components/EmployeeStatusChip';
import { parseApiError } from '../../lib/redux/baseQuery';


interface ManagerEmployeesViewProps {
  role: string | undefined;
}

function ManagerEmployeesView({ role }: ManagerEmployeesViewProps) {
  const currentUserId = useAppSelector((state) => state.staffAuth.user?.id ?? null);
  const creatableRoles = getCreatableRoles(role);
  const canCreate = creatableRoles.length > 0;

  const { data: employees, isLoading, isError, error, refetch } = useGetEmployeesQuery();
  const {
    data: barbers,
    isLoading: isBarbersLoading,
    isError: isBarbersError,
    error: barbersError,
  } = useGetBarbersQuery();
  const [updateEmployeeStatus, { isLoading: isUpdatingStatus }]= useUpdateEmployeeStatusMutation();

  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [scheduleTargetId, setScheduleTargetId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const handleChangeStatus =async (
    employee: Employee, 
    status: ManageableEmployeeStatus
  ): Promise<void> => {
    setStatusError(null);
    try {
      await updateEmployeeStatus({ employeeId: employee.id, body: { status } }).unwrap();
      setFeedback(status === 'ACTIVE' ? 'Empleado Activado' : 'Empleado Desactivado');

    } catch (error) {
      setStatusError(parseApiError(error)?.message ?? 'No se pudo actualizar el estado');
    }
  }

  const barbersById = useMemo(
  () => new Map((barbers ?? []).map((barber) => [barber.id, barber] as const)),
  [barbers],
);

  const scheduleTarget = employees?.find((employee) => employee.id === scheduleTargetId) ?? null;
  const scheduleProfile = scheduleTarget?.barberProfile ?? null;

  return (
    <Box component="section" aria-labelledby="employees-title">
      <Stack
        direction="row"
        sx={{
          mb: 2,
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography id="employees-title" variant="h5" component="h1">
          Empleados
        </Typography>
        {canCreate && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setFormOpen(true)}>
            Nuevo empleado
          </Button>
        )}
      </Stack>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress aria-label="Cargando empleados" />
        </Box>
      )}

      {isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()}>
              Reintentar
            </Button>
          }
        >
          {parseApiError(error)?.message ?? 'Error al cargar los empleados'}
        </Alert>
      )}

      {statusError && (
        <Alert severity='error' onClose={() => setStatusError(null)} sx={{ mb: 2}}>
          {statusError}
        </Alert>
      )}

      {employees && (
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Listado de empleados">
            <TableHead>
              <TableRow>
                <TableCell>Nombre / Email</TableCell>
                <TableCell>Rol</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Especialidades</TableCell>
                <TableCell align="right">Comisión</TableCell>
                <TableCell>Perfil barbero</TableCell>
                <TableCell align="right">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {employees.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    No hay empleados registrados.
                  </TableCell>
                </TableRow>
              )}
              {employees.map((employee) => {
                const profile = employee.barberProfile;
                return (
                  <TableRow key={employee.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {employee.fullName ?? '—'}
                        </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {employee.email}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip size="small" color="primary" label={ROLE_LABELS[employee.role]} />
                    </TableCell>
                    <TableCell>
                      <EmployeeStatusChip status={employee.status}/>
                    </TableCell>
                    <TableCell>
                      <Stack
                        direction="row"
                        spacing={0.5}
                        useFlexGap
                        sx={{ flexWrap: 'wrap' }}
                      >
                        {(profile?.specialties.length ?? 0) === 0 && '—'}
                        {profile?.specialties.map((specialty) => (
                          <Chip key={specialty} size="small" variant="outlined" label={specialty} />
                        ))}
                      </Stack>
                    </TableCell>
                    <TableCell align="right">
                      {profile ? `${profile.commissionRate}%` : '—'}
                    </TableCell>
                    <TableCell>
                      {profile ? (
                        <Chip
                          size="small"
                          color={profile.isActive ? 'success' : 'default'}
                          label={profile.isActive ? 'Activo' : 'Inactivo'}
                        />
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'flex-end' }}>
                      {profile && (
                        <Button
                          size="small"
                          startIcon={<ScheduleIcon />}
                          onClick={() => setScheduleTargetId(employee.id)}
                          aria-label={`Editar horario de ${employee.fullName ?? employee.email}`}
                        >
                          Horario
                        </Button>
                      )}
                      <EmployeeStatusAction 
                      employee={employee}
                      currentUserId={currentUserId}
                      canManageRole={creatableRoles.includes(employee.role)}
                      isBusy={isUpdatingStatus}
                      onChangeStatus={handleChangeStatus}
                      />
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {canCreate && (
        <EmployeeForm
          open={formOpen}
          onClose={() => setFormOpen(false)}
          onSuccess={setFeedback}
        />
      )}

      <Dialog
        open={scheduleTarget !== null}
        onClose={() => setScheduleTargetId(null)}
        fullWidth
        maxWidth="md"
        aria-labelledby="schedule-dialog-title"
      >
        <DialogTitle id="schedule-dialog-title">Horario laboral</DialogTitle>
        <DialogContent>
          {isBarbersLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress aria-label="Cargando horario" />
            </Box>
          )}
          {isBarbersError && (
            <Alert severity="error">
              {parseApiError(barbersError)?.message ?? 'Error al cargar los horarios'}
            </Alert>
          )}
          {scheduleTarget && scheduleProfile && !isBarbersLoading && !isBarbersError && (
            <ScheduleEditor
              key={scheduleProfile.id}
              barberProfileId={scheduleProfile.id}
              title={scheduleTarget.fullName ?? scheduleTarget.email}
              schedules={barbersById.get(scheduleProfile.id)?.schedules ?? []}
              onSaved={() => setFeedback('Horario guardado')}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setScheduleTargetId(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={feedback !== null}
        autoHideDuration={4000}
        onClose={() => setFeedback(null)}
      >
        <Alert severity="success" onClose={() => setFeedback(null)}>
          {feedback ?? ''}
        </Alert>
      </Snackbar>
    </Box>
  );
}

function MyProfileView() {
  const { data: employee, isLoading, isError, error, refetch } = useGetMyEmployeeQuery();

  return (
    <Box component="section" aria-labelledby="my-profile-title">
      <Typography id="my-profile-title" variant="h5" component="h1" sx={{ mb: 2 }}>
        Mi perfil
      </Typography>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress aria-label="Cargando perfil" />
        </Box>
      )}

      {isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()}>
              Reintentar
            </Button>
          }
        >
          {parseApiError(error)?.message ?? 'Error al cargar tu perfil'}
        </Alert>
      )}

      {employee && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={1}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                {employee.fullName ?? employee.email}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {employee.email}
            </Typography>
            <Stack direction="row" spacing={1}>
              <Chip size="small" color="primary" label={ROLE_LABELS[employee.role]} />
              <EmployeeStatusChip status={employee.status} />
            </Stack>
            {employee.barberProfile && (
              <Stack spacing={1} sx={{ pt: 1 }}>
                {employee.barberProfile.bio && (
                  <Typography variant="body2">{employee.barberProfile.bio}</Typography>
                )}
                <Stack
                  direction="row"
                  spacing={0.5}
                  useFlexGap
                  sx={{ flexWrap: 'wrap' }}
                >
                  {employee.barberProfile.specialties.map((specialty) => (
                    <Chip key={specialty} size="small" variant="outlined" label={specialty} />
                  ))}
                </Stack>
                <Typography variant="body2">
                  Comisión: {employee.barberProfile.commissionRate}%
                </Typography>
              </Stack>
            )}
          </Stack>
        </Paper>
      )}
    </Box>
  );
}

export function EmployeesPage() {
  const role = useAppSelector((state) => state.staffAuth.user?.role);

  if (role === 'OWNER' || role === 'ADMIN') {
    return <ManagerEmployeesView role={role} />;
  }
  if (role === 'RECEPTIONIST' || role === 'BARBER') {
    return <MyProfileView />;
  }
  return null;
}