'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactElement } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatMXN } from '@/features/appointments/appointments.utils';
import type { RevenueSplitSlice } from '../dashboard.types';

interface RevenueSplitCardProps {
    slices: readonly RevenueSplitSlice[];
    totalRevenue: number;
    netRevenue: number;
    }

    export function RevenueSplitCard({
    slices,
    totalRevenue,
    netRevenue,
    }: RevenueSplitCardProps): ReactElement {
    return (
        <Paper sx={{ p: 2.5 }}>
        <Box sx={{ mb: 1.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Distribución del ingreso
            </Typography>
            <Typography variant="caption" color="text.secondary">
            Ganancia neta de barbería vs. comisiones
            </Typography>
        </Box>

        {slices.length === 0 ? (
            <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
                Aún no hay ingresos registrados este mes.
            </Typography>
            </Box>
        ) : (
            <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: 'center', justifyContent: 'space-between' }}
            >
            <Box sx={{ position: 'relative', width: 165, height: 165, flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                    data={[...slices]}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={74}
                    paddingAngle={3}
                    stroke="none"
                    >
                    {slices.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                    ))}
                    </Pie>
                    <Tooltip
                    formatter={(value: unknown) => formatMXN(Number(value) || 0)}
                    />
                </PieChart>
                </ResponsiveContainer>

                <Box
                sx={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    pointerEvents: 'none',
                }}
                >
                <Typography variant="caption" color="text.secondary">
                    Total
                </Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {formatMXN(totalRevenue)}
                </Typography>
                </Box>
            </Box>

            <Stack spacing={1.25} sx={{ width: '100%' }}>
                {slices.map((slice) => (
                <Stack
                    key={slice.name}
                    direction="row"
                    sx={{ justifyContent: 'space-between', alignItems: 'center' }}
                >
                    <Chip
                    label={slice.name}
                    size="small"
                    sx={{
                        bgcolor: slice.color,
                        color: '#FFFFFF',
                        fontWeight: 600,
                    }}
                    />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {formatMXN(slice.value)}
                    </Typography>
                </Stack>
                ))}
            </Stack>
            </Stack>
        )}

        <Divider sx={{ my: 1.5 }} />

        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" color="text.secondary">
            Utilidad retenida en caja
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#059669' }}>
            {formatMXN(netRevenue)}
            </Typography>
        </Stack>
        </Paper>
    );
    }