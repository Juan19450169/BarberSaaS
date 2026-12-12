'use client';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactElement } from 'react';
import {
    Area,
    AreaChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    } from 'recharts';
    import { formatMXN } from '@/features/appointments/appointments.utils';
    import type { DailySeriesPoint } from '../dashboard.types';

    interface AppointmentsTrendCardProps {
    series: readonly DailySeriesPoint[];
    completedCount: number;
    averageTicket: number;
    }

    export function AppointmentsTrendCard({
    series,
    completedCount,
    averageTicket,
    }: AppointmentsTrendCardProps): ReactElement {
    return (
        <Paper sx={{ p: 2.5 }}>
        <Stack
            direction="row"
            sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}
        >
            <Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Flujo de servicios
            </Typography>
            <Typography variant="caption" color="text.secondary">
                Citas atendidas y ticket promedio
            </Typography>
            </Box>
            <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Ticket promedio
            </Typography>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0F766E' }}>
                {formatMXN(averageTicket)}
            </Typography>
            </Box>
        </Stack>

        <Typography variant="h5" sx={{ fontWeight: 700, mb: 1.5, color: '#0F766E' }}>
            {completedCount} servicios
        </Typography>

        {series.length === 0 ? (
            <Box sx={{ py: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
                Sin datos de tendencia aún.
            </Typography>
            </Box>
        ) : (
            <Box sx={{ width: '100%', height: 120 }}>
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={[...series]} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <defs>
                    <linearGradient id="barberTealFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0.02} />
                    </linearGradient>
                </defs>
                <XAxis dataKey="label" hide />
                <Tooltip
                    formatter={(value: unknown) => [`${Number(value) || 0} cita(s)`, 'Atendidas']}
                    contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    }}
                />
                <Area
                    type="monotone"
                    dataKey="completedCount"
                    stroke="#0F766E"
                    strokeWidth={2.5}
                    fill="url(#barberTealFill)"
                    dot={{ r: 3, fill: '#0F766E' }}
                />
                </AreaChart>
            </ResponsiveContainer>
            </Box>
        )}
        </Paper>
    );
    }