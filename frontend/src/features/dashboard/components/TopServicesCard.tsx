    'use client';

    import ContentCutIcon from '@mui/icons-material/ContentCut';
    import Box from '@mui/material/Box';
    import Chip from '@mui/material/Chip';
    import Divider from '@mui/material/Divider';
    import Paper from '@mui/material/Paper';
    import Stack from '@mui/material/Stack';
    import Typography from '@mui/material/Typography';
    import type { ReactElement } from 'react';
    import { formatMXN } from '@/features/appointments/appointments.utils';
    import type { TopServiceRow } from '../dashboard.types';

    interface TopServicesCardProps {
    rows: readonly TopServiceRow[];
    monthLabel: string;
    }

    export function TopServicesCard({ rows, monthLabel }: TopServicesCardProps): ReactElement {
    return (
        <Paper sx={{ p: 2.5, height: '100%' }}>
        <Box sx={{ mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Servicios más solicitados
            </Typography>
            <Typography variant="caption" color="text.secondary">
            Top 5 del mes ({monthLabel})
            </Typography>
        </Box>

        {rows.length === 0 ? (
            <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
                Sin servicios completados este mes.
            </Typography>
            </Box>
        ) : (
            <Stack divider={<Divider flexItem />} spacing={1.5}>
            {rows.map((service) => (
                <Stack
                key={service.serviceId}
                direction="row"
                spacing={1.5}
                sx={{ justifyContent: 'space-between', alignItems: 'center', py: 0.5 }}
                >
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Box
                    sx={{
                        width: 38,
                        height: 38,
                        borderRadius: 2,
                        bgcolor: '#FEF3C7',
                        color: '#B45309',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                    }}
                    >
                    <ContentCutIcon fontSize="small" />
                    </Box>
                    <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {service.serviceName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {formatMXN(service.price)} · {service.durationMinutes} min · Total:{' '}
                        {formatMXN(service.revenue)}
                    </Typography>
                    </Box>
                </Stack>

                <Chip
                    label={`${service.count} cita(s)`}
                    size="small"
                    sx={{ bgcolor: '#F1F5F9', color: '#1E293B', fontWeight: 600 }}
                />
                </Stack>
            ))}
            </Stack>
        )}
        </Paper>
    );
    }