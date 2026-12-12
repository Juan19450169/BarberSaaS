'use client';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import type { ReactElement } from 'react';
import { formatMXN } from '@/features/appointments/appointments.utils';
import type { BarberPerformanceRow } from '../dashboard.types';

interface BarberPerformanceCardProps {
  rows: readonly BarberPerformanceRow[];
  monthLabel: string;
}

export function BarberPerformanceCard({
  rows,
  monthLabel,
}: BarberPerformanceCardProps): ReactElement {
  return (
    <Paper sx={{ p: 2.5, height: '100%' }}>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Rendimiento por barbero
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Citas completadas y comisiones estimadas ({monthLabel})
        </Typography>
      </Box>

      {rows.length === 0 ? (
        <Box sx={{ py: 4, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Aún no hay citas completadas en este mes.
          </Typography>
        </Box>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Barbero</TableCell>
                <TableCell align="right">Citas</TableCell>
                <TableCell align="right">Ingresos</TableCell>
                <TableCell align="right">Comisión</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.barberProfileId} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {row.barberName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Tasa: {row.commissionRate}%
                    </Typography>
                  </TableCell>
                  <TableCell align="right">{row.completedAppointments}</TableCell>
                  <TableCell align="right">{formatMXN(row.revenue)}</TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" color="success.main" sx={{ fontWeight: 600 }}>
                      {formatMXN(row.estimatedCommission)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  );
}