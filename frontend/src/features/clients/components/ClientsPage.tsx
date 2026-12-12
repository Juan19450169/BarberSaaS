// src/features/clients/components/ClientsPage.tsx
'use client';

import { useEffect, useState } from 'react';
import type { ReactElement, ChangeEvent } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useAppSelector } from '@/store/hooks';
import { parseApiError } from '@/lib/redux/baseQuery';
import {
  useGetClientsQuery,
  useUpdateClientStatusMutation,
} from '@/features/clients/clientsApi';
import { ClientStatusChip } from '@/features/clients/components/ClientStatusChip';
import { ClientFormDialog } from '@/features/clients/components/ClientFormDialog';
import { ClientAppointmentsDrawer } from '@/features/clients/components/ClientAppointmentsDrawer';
import { getClientDisplayName } from '@/features/clients/clients.types';
import type {
  Client,
  ClientStatus,
  ListClientsParams,
  UpdatableClientStatus,
} from '@/features/clients/clients.types';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

interface Notification {
  severity: 'success' | 'error';
  message: string;
}

const CREATE_ROLES: ReadonlyArray<string> = ['OWNER', 'ADMIN', 'RECEPTIONIST'];
const MANAGE_ROLES: ReadonlyArray<string> = ['OWNER', 'ADMIN'];

const useDebouncedValue = <T,>(value: T, delayMs: number): T => {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
};

const isToggleable = (status: ClientStatus): status is UpdatableClientStatus =>
  status === 'ACTIVE' || status === 'INACTIVE';

export function ClientsPage(): ReactElement {
  const role = useAppSelector((state) => state.staffAuth.user?.role);
  const canCreate = role !== undefined && CREATE_ROLES.includes(role);
  const canManage = role !== undefined && MANAGE_ROLES.includes(role);

  const [searchInput, setSearchInput] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const debouncedSearch = useDebouncedValue<string>(searchInput, 300);

  const params: ListClientsParams = {};
  if (debouncedSearch.trim().length > 0) params.search = debouncedSearch.trim();
  if (statusFilter !== 'ALL') params.status = statusFilter;

  const { data, isLoading, isFetching, isError, refetch } = useGetClientsQuery(params);
  const [updateClientStatus, { isLoading: isUpdating }] = useUpdateClientStatusMutation();

  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [drawerClient, setDrawerClient] = useState<Client | null>(null);
  const [toggleTarget, setToggleTarget] = useState<Client | null>(null);
  const [notification, setNotification] = useState<Notification | null>(null);

  const targetNextStatus: UpdatableClientStatus | null =
    toggleTarget && isToggleable(toggleTarget.status)
      ? toggleTarget.status === 'ACTIVE'
        ? 'INACTIVE'
        : 'ACTIVE'
      : null;

  const handleConfirmToggle = async (): Promise<void> => {
    if (!toggleTarget || !targetNextStatus) return;
    try {
      await updateClientStatus({ id: toggleTarget.id, status: targetNextStatus }).unwrap();
      setNotification({
        severity: 'success',
        message: targetNextStatus === 'ACTIVE' ? 'Cliente activado' : 'Cliente desactivado',
      });
    } catch (error: unknown) {
      const parsed = parseApiError(error);
      setNotification({
        severity: 'error',
        message: parsed?.message ?? 'No se pudo actualizar el estado del cliente',
      });
    } finally {
      setToggleTarget(null);
    }
  };

  const clients: Client[] = data ?? [];

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}
      >
        <Typography variant="h4" component="h1">
          Clientes
        </Typography>
        {canCreate && (
          <Button variant="contained" onClick={() => setFormOpen(true)}>
            + Nuevo cliente
          </Button>
        )}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          label="Buscar por nombre o correo"
          value={searchInput}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchInput(e.target.value)}
          size="small"
          sx={{ flexGrow: 1 }}
        />
        <TextField
          select
          label="Estado"
          value={statusFilter}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setStatusFilter(e.target.value as StatusFilter)
          }
          size="small"
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="ALL">Todos</MenuItem>
          <MenuItem value="ACTIVE">Activos</MenuItem>
          <MenuItem value="INACTIVE">Inactivos</MenuItem>
        </TextField>
      </Stack>

      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()}>
              Reintentar
            </Button>
          }
        >
          No se pudieron cargar los clientes
        </Alert>
      )}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Nombre completo</TableCell>
              <TableCell>Correo electrónico</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                  <CircularProgress size={28} />
                </TableCell>
              </TableRow>
            )}

            {!isLoading && !isError && clients.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    No se encontraron clientes
                  </Typography>
                </TableCell>
              </TableRow>
            )}

            {clients.map((client) => (
              <TableRow key={client.id} hover sx={{ opacity: isFetching ? 0.7 : 1 }}>
                <TableCell>{getClientDisplayName(client)}</TableCell>
                <TableCell>{client.email}</TableCell>
                <TableCell>
                  <ClientStatusChip status={client.status} />
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                    <Button size="small" onClick={() => setDrawerClient(client)}>
                      Ver citas
                    </Button>
                    {canManage && isToggleable(client.status) && (
                      <Button
                        size="small"
                        color={client.status === 'ACTIVE' ? 'error' : 'success'}
                        onClick={() => setToggleTarget(client)}
                      >
                        {client.status === 'ACTIVE' ? 'Desactivar' : 'Activar'}
                      </Button>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <ClientFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onCreated={(client) =>
          setNotification({
            severity: 'success',
            message: `Cliente ${getClientDisplayName(client)} creado`,
          })
        }
      />

      <ClientAppointmentsDrawer client={drawerClient} onClose={() => setDrawerClient(null)} />

      <Dialog open={toggleTarget !== null} onClose={() => !isUpdating && setToggleTarget(null)}>
        <DialogTitle>
          {targetNextStatus === 'ACTIVE' ? 'Activar cliente' : 'Desactivar cliente'}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {toggleTarget
              ? `¿Confirmas ${targetNextStatus === 'ACTIVE' ? 'activar' : 'desactivar'} a ${getClientDisplayName(toggleTarget)}?`
              : ''}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToggleTarget(null)} disabled={isUpdating}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color={targetNextStatus === 'ACTIVE' ? 'success' : 'error'}
            onClick={() => void handleConfirmToggle()}
            disabled={isUpdating}
          >
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={notification !== null}
        autoHideDuration={4000}
        onClose={() => setNotification(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={notification?.severity ?? 'success'}
          onClose={() => setNotification(null)}
          sx={{ width: '100%' }}
        >
          {notification?.message ?? ''}
        </Alert>
      </Snackbar>
    </Box>
  );
}