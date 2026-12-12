'use client';

import PersonAddIcon from '@mui/icons-material/PersonAdd';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMemo, useState, type ReactElement } from 'react';
import {
    ClientFormDialog,
    getClientDisplayName,
    useGetClientsQuery,
    type Client,
    } from '@/features/clients';

    interface ClientSelectorFieldProps {
    value: string;
    onChange: (clientId: string) => void;
    onBlur?: () => void;
    error?: boolean;
    helperText?: string;
    disabled?: boolean;
    }

    export function ClientSelectorField({
    value,
    onChange,
    onBlur,
    error = false,
    helperText,
    disabled = false,
    }: ClientSelectorFieldProps): ReactElement {
    const [quickCreateOpen, setQuickCreateOpen] = useState(false);

    const { data: clients, isLoading } = useGetClientsQuery({ status: 'ACTIVE' });

    const options = useMemo<Client[]>(() => clients ?? [], [clients]);

    const selectedClient = useMemo<Client | null>(
        () => options.find((client) => client.id === value) ?? null,
        [options, value],
    );

    return (
        <>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
            <Autocomplete
            fullWidth
            options={options}
            value={selectedClient}
            loading={isLoading}
            disabled={disabled}
            getOptionLabel={(option) => `${getClientDisplayName(option)} (${option.email})`}
            isOptionEqualToValue={(option, val) => option.id === val.id}
            onChange={(_event, newValue) => {
                onChange(newValue?.id ?? '');
            }}
            onBlur={onBlur}
            noOptionsText="No hay clientes activos con ese nombre o correo"
            renderOption={(props, option) => {
                const { key, ...rest } = props;
                return (
                <Box component="li" key={key} {...rest}>
                    <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {getClientDisplayName(option)}
                        </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {option.email}
                    </Typography>
                    </Box>
                </Box>
                );
            }}
            renderInput={(params) => (
                <TextField
                {...params}
                label="Cliente"
                required
                error={error}
                helperText={helperText ?? 'Busca por nombre o correo electrónico'}
                />
            )}
            />

            <Button
            variant="outlined"
            size="small"
            startIcon={<PersonAddIcon />}
            disabled={disabled}
            onClick={() => setQuickCreateOpen(true)}
            sx={{ mt: 0.5, minWidth: 115, height: 48, whiteSpace: 'nowrap' }}
            >
            Nuevo
            </Button>
        </Stack>

        <ClientFormDialog
            open={quickCreateOpen}
            onClose={() => setQuickCreateOpen(false)}
            onCreated={(created) => {
            onChange(created.id);
            }}
        />
        </>
    );
    }