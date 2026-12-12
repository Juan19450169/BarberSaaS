'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactElement } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
    } from 'recharts';
    import { formatMXN } from '@/features/appointments/appointments.utils';
    import type { DailySeriesPoint } from '../dashboard.types';

    interface RevenueChartCardProps {
    series: readonly DailySeriesPoint[];
    monthRevenue: number;
    peakDayLabel: string | null;
    monthLabel: string;
    }

    export function RevenueChartCard({
    series,
    monthRevenue,
    peakDayLabel,
    monthLabel,
    }: RevenueChartCardProps): ReactElement {
    return (
        <Paper sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Stack
            direction="row"
            sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}
        >
            <Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Resumen de ingresos
            </Typography>
            <Typography variant="caption" color="text.secondary">
                Facturación por día ({monthLabel})
            </Typography>
            </Box>
            <Chip
            label="Citas completadas"
            size="small"
            sx={{ bgcolor: '#FEF3C7', color: '#92400E', fontWeight: 600 }}
            />
        </Stack>

        <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary">
            Acumulado del mes
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#1E293B' }}>
            {formatMXN(monthRevenue)}
            </Typography>
        </Box>

        {series.length === 0 ? (
            <Box sx={{ py: 8, textAlign: 'center', flexGrow: 1 }}>
            <Typography variant="body2" color="text.secondary">
                Completa citas este mes para visualizar la gráfica de ingresos.
            </Typography>
            </Box>
        ) : (
            <Box sx={{ width: '100%', height: 240, flexGrow: 1 }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...series]} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                />
                <YAxis
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val: number) => `$${val}`}
                />
                <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    formatter={(value: unknown) => [formatMXN(Number(value) || 0), 'Ingresos']}
                    contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                    }}
                />
                <Bar
                    dataKey="revenue"
                    fill="#1E293B"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                />
                </BarChart>
            </ResponsiveContainer>
            </Box>
        )}

        <Divider sx={{ my: 1.5 }} />

        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" color="text.secondary">
            {series.length} día(s) con actividad
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 600, color: '#B45309' }}>
            {peakDayLabel ? `Día pico: ${peakDayLabel}` : 'Sin día pico aún'}
            </Typography>
        </Stack>
        </Paper>
    );
    }