'use client';

import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import type { ReactElement } from 'react';
import type { Appointment } from '@/features/appointments/appointments.types';
import { formatMXN, isCompletableStatus } from '@/features/appointments/appointments.utils';
import { AppointmentStatusChip } from '@/features/appointments/components/AppointmentStatusChip';

interface TodayAgendaCardProps {
  appointments: readonly Appointment[];
  clientNameById: ReadonlyMap<string, string>;
  barberNameById: ReadonlyMap<string, string>;
  serviceNameById: ReadonlyMap<string, string>;
  isCompleting: boolean;
  onComplete: (appointment: Appointment) => void;
}

function formatHour(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}

export function TodayAgendaCard({
  appointments,
  clientNameById,
  barberNameById,
  serviceNameById,
  isCompleting,
  onComplete,
}: TodayAgendaCardProps): ReactElement {
  return (
    <Paper sx={{ p: 2.5, height: '100%' }}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Agenda de hoy
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {appointments.length === 0
              ? 'Sin citas programadas para hoy'
              : `${appointments.length} cita(s) en el día`}
          </Typography>
        </Box>
        <Button
          component={Link}
          href="/appointments"
          size="small"
          endIcon={<ArrowForwardIcon />}
        >
          Ver agenda
        </Button>
      </Stack>

      {appointments.length === 0 ? (
        <Box sx={{ py: 5, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            No hay citas registradas para el día de hoy.
          </Typography>
        </Box>
      ) : (
        <Stack divider={<Divider flexItem />} spacing={1.5}>
          {appointments.slice(0, 8).map((appt) => (
            <Stack
              key={appt.id}
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'center' },
                py: 0.5,
              }}
            >
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Typography
                  variant="subtitle2"
                  sx={{ minWidth: 56, color: 'primary.main', fontWeight: 700 }}
                >
                  {formatHour(appt.scheduledAt)}
                </Typography>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {clientNameById.get(appt.clientId) ?? `Cliente #${appt.clientId.slice(0, 6)}`}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {serviceNameById.get(appt.serviceId) ?? 'Servicio'} ·{' '}
                    {barberNameById.get(appt.barberProfileId) ?? 'Barbero'} ·{' '}
                    {formatMXN(Number(appt.totalPrice))}
                  </Typography>
                </Box>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <AppointmentStatusChip status={appt.status} />
                {isCompletableStatus(appt.status) && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="success"
                    disabled={isCompleting}
                    onClick={() => onComplete(appt)}
                  >
                    Completar
                  </Button>
                )}
              </Stack>
            </Stack>
          ))}
        </Stack>
      )}
    </Paper>
  );
}