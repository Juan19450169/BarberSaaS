'use client';

import ContentCutIcon from '@mui/icons-material/ContentCut';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactElement } from 'react';
import type { BarberProfile } from '@/features/employees/employees.types';

interface BarberShowcaseCardProps {
    barber: BarberProfile;
    barberName: string;
    isSelected: boolean;
    onSelectBarber: (barberId: string) => void;
    }

    export function BarberShowcaseCard({
    barber,
    barberName,
    isSelected,
    onSelectBarber,
    }: BarberShowcaseCardProps): ReactElement {
    const initial = barberName.trim().charAt(0).toUpperCase() || 'B';

    return (
        <Paper
        variant={isSelected ? 'outlined' : 'elevation'}
        sx={{
            p: 2.5,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderWidth: isSelected ? 2 : 1,
            borderColor: isSelected ? '#D97706' : 'divider',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: 4,
            },
        }}
        >
        <Box>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1.5 }}>
            <Avatar
                sx={{
                bgcolor: isSelected ? '#D97706' : '#1E293B',
                color: '#FFFFFF',
                fontWeight: 700,
                width: 46,
                height: 46,
                }}
            >
                {initial}
            </Avatar>
            <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                {barberName}
                </Typography>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 0.4 }}>
                <ContentCutIcon sx={{ fontSize: 14, color: '#D97706' }} />
                <Typography variant="caption" color="text.secondary">
                    Barbero profesional
                </Typography>
                </Stack>
            </Box>
            </Stack>

            <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: 42 }}>
            {barber.bio && barber.bio.trim().length > 0
                ? barber.bio
                : 'Especialista en cortes clásicos, desvanecidos y arreglo de barba.'}
            </Typography>

            <Box sx={{ mb: 2 }}>
            <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: 'block', mb: 0.75, fontWeight: 600 }}
            >
                Especialidades
            </Typography>
            {barber.specialties.length === 0 ? (
                <Chip label="Corte general" size="small" />
            ) : (
                <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                {barber.specialties.map((spec) => (
                    <Chip
                    key={spec}
                    label={spec}
                    size="small"
                    sx={{
                        bgcolor: '#FEF3C7',
                        color: '#92400E',
                        fontWeight: 600,
                    }}
                    />
                ))}
                </Stack>
            )}
            </Box>
        </Box>

        <Button
            fullWidth
            variant={isSelected ? 'contained' : 'outlined'}
            sx={
            isSelected
                ? { bgcolor: '#1E293B', '&:hover': { bgcolor: '#0F172A' } }
                : { borderColor: '#1E293B', color: '#1E293B' }
            }
            onClick={() => onSelectBarber(barber.id)}
        >
            {isSelected ? 'Barbero seleccionado' : 'Reservar con él'}
        </Button>
        </Paper>
    );
    }