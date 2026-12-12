// src/features/appointments/components/ClientSelectorField.tsx
// Asume props existentes { value, onChange(id), error?, helperText?, disabled? }; ajusta si difieren.
'use client';

import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useGetClientsQuery } from '@/features/clients/clientsApi';
import { ClientFormDialog } from '@/features/clients/components/ClientFormDialog';
import { getClientDisplayName } from '@/features/clients/clients.types';
import type { Client } from '@/features/clients/clients.types';

interface ClientSelectorFieldProps {
  value: string;
  onChange: (clientId: string) => void;
  error?: boolean;
  helperText?: string;
  disabled?: boolean;
}

export function ClientSelectorField({
  value,
  onChange,
  error = false,
  helperText,
  disabled = false,
}: ClientSelectorFieldProps): ReactElement {
  const { data, isLoading } = useGetClientsQuery({ status: 'ACTIVE' });
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [justCreated, setJustCreated] = useState<Client | null>(null);

  const options: Client[] = useMemo(() => {
    const list = data ?? [];
    if (justCreated && !list.some((c) => c.id === justCreated.id)) return [justCreated, ...list];
    return list;
  }, [data, justCreated]);

  const selected: Client | null = options.find((c) => c.id === value) ?? null;

  return (
    <>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Autocomplete<Client, false, false, false>
          fullWidth
          options={options}
          loading={isLoading}
          disabled={disabled}
          value={selected}
          onChange={(_event, client) => onChange(client?.id ?? '')}
          isOptionEqualToValue={(option, val) => option.id === val.id}
          getOptionLabel={(option) => getClientDisplayName(option)}
          noOptionsText="Sin clientes activos"
          renderOption={(props, option) => {
            const { key, ...rest } = props;
            return (
              <Box component="li" key={key} {...rest}>
                <Stack>
                  <Typography variant="body2">{getClientDisplayName(option)}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {option.email}
                  </Typography>
                </Stack>
              </Box>
            );
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Cliente"
              error={error}
              helperText={helperText}
              required
            />
          )}
        />
        <Button
          variant="outlined"
          size="small"
          disabled={disabled}
          onClick={() => setDialogOpen(true)}
          sx={{ whiteSpace: 'nowrap', minHeight: 56, flexShrink: 0 }}
        >
          + Nuevo cliente
        </Button>
      </Stack>

      <ClientFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={(client) => {
          setJustCreated(client);
          onChange(client.id);
        }}
      />
    </>
  );
}