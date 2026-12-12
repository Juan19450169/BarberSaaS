// src/features/clients/components/ClientAppointmentsDrawer.tsx
'use client';

import type { ReactElement } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import { useGetAppointmentsQuery } from '@/features/appointments/appointmentsApi';
import { AppointmentStatusChip } from '@/features/appointments/components/AppointmentStatusChip';
import { ClientStatusChip } from '@/features/clients/components/ClientStatusChip';
import { getClientDisplayName } from '@/features/clients/clients.types';
import type { Client } from '@/features/clients/clients.types';

interface ClientAppointmentsDrawerProps {
  client: Client | null;
  onClose: () => void;
}

const currencyFormatter = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

export function ClientAppointmentsDrawer({
  client,
  onClose,
}: ClientAppointmentsDrawerProps): ReactElement {
  const { data, isLoading, isError, refetch } = useGetAppointmentsQuery(
    { clientId: client?.id ?? '', limit: 20 },
    { skip: !client },
  );

  return (
    <Drawer anchor="right" open={client !== null} onClose={onClose}>
      <Box sx={{ width: { xs: '100vw', sm: 420 }, p: 2 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">Historial del cliente</Typography>
          <IconButton onClick={onClose} aria-label="Cerrar">
            <CloseIcon />
          </IconButton>
        </Stack>

        {client && (
          <Stack spacing={0.5} sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {getClientDisplayName(client)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {client.email}
            </Typography>
            <Box sx={{ pt: 0.5 }}>
              <ClientStatusChip status={client.status} />
            </Box>
          </Stack>
        )}

        <Divider sx={{ mb: 1 }} />
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Últimas citas
        </Typography>

        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        )}

        {isError && (
          <Alert severity="error" action={<button onClick={() => void refetch()}>Reintentar</button>}>
            No se pudo cargar el historial de citas
          </Alert>
        )}

        {!isLoading && !isError && (data?.length ?? 0) === 0 && (
          <Typography variant="body2" color="text.secondary">
            Este cliente aún no tiene citas.
          </Typography>
        )}

        <List disablePadding>
          {(data ?? []).map((appointment) => (
            <ListItem key={appointment.id} divider disableGutters>
              <Stack spacing={0.5} sx={{ width: '100%' }}>
                <Stack
                  direction="row"
                  sx={{ justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <Typography variant="body2">{formatDateTime(appointment.scheduledAt)}</Typography>
                  <AppointmentStatusChip status={appointment.status} />
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Total: {currencyFormatter.format(Number(appointment.totalPrice))}
                </Typography>
              </Stack>
            </ListItem>
          ))}
        </List>
      </Box>
    </Drawer>
  );
}