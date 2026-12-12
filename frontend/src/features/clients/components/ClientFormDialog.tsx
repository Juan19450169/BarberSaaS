// src/features/clients/components/ClientFormDialog.tsx
'use client';

import { useState } from 'react';
import type { ReactElement, ChangeEvent } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { parseApiError } from '@/lib/redux/baseQuery';
import { useCreateClientMutation } from '@/features/clients/clientsApi';
import type { Client, CreateClientDto } from '@/features/clients/clients.types';

interface ClientFormDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (client: Client) => void;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validate = (fullName: string, email: string, password: string): FormErrors => {
  const errors: FormErrors = {};
  if (fullName.trim().length === 0) errors.fullName = 'El nombre es obligatorio';
  if (email.trim().length === 0) errors.email = 'El correo es obligatorio';
  else if (!EMAIL_REGEX.test(email.trim())) errors.email = 'Correo electrónico inválido';
  if (password.length > 0 && (password.length < 8 || new TextEncoder().encode(password).length > 72)) {
    errors.password = 'La contraseña debe tener entre 8 y 72 caracteres';
  }
  return errors;
};

export function ClientFormDialog({ open, onClose, onCreated }: ClientFormDialogProps): ReactElement {
  const [createClient, { isLoading }] = useCreateClientMutation();
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [successOpen, setSuccessOpen] = useState<boolean>(false);

  const resetForm = (): void => {
    setFullName('');
    setEmail('');
    setPassword('');
    setErrors({});
    setApiError(null);
  };

  const handleClose = (): void => {
    if (isLoading) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (): Promise<void> => {
    setApiError(null);
    const found = validate(fullName, email, password);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const dto: CreateClientDto = { fullName: fullName.trim(), email: email.trim() };
    if (password.length > 0) dto.password = password;

    try {
      const created = await createClient(dto).unwrap();
      setSuccessOpen(true);
      resetForm();
      onClose();
      onCreated?.(created);
    } catch (error: unknown) {
      const parsed = parseApiError(error);
      if (parsed?.code === 'EMAIL_ALREADY_EXISTS') {
        setApiError('Ya existe un cliente registrado con ese correo en esta barbería');
      } else if (parsed?.code === 'INVALID_REQUEST') {
        setApiError(parsed.message ?? 'Los datos enviados no son válidos');
      } else {
        setApiError(parsed?.message ?? 'No se pudo crear el cliente. Intenta de nuevo.');
      }
    }
  };

  return (
    <>
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle>Nuevo cliente</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {apiError && <Alert severity="error">{apiError}</Alert>}
            <TextField
              label="Nombre completo"
              value={fullName}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setFullName(e.target.value)}
              error={Boolean(errors.fullName)}
              helperText={errors.fullName}
              required
              fullWidth
              autoFocus
            />
            <TextField
              label="Correo electrónico"
              type="email"
              value={email}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
              error={Boolean(errors.email)}
              helperText={errors.email}
              required
              fullWidth
            />
            <TextField
              label="Contraseña"
              type="password"
              value={password}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
              error={Boolean(errors.password)}
              helperText={
                errors.password ??
                'Opcional: si se deja vacío, se genera acceso automático para mostrador'
              }
              fullWidth
              slotProps={{ htmlInput: { autoComplete: 'new-password' } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button variant="contained" onClick={() => void handleSubmit()} disabled={isLoading}>
            {isLoading ? 'Guardando…' : 'Crear cliente'}
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar
        open={successOpen}
        autoHideDuration={4000}
        onClose={() => setSuccessOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" onClose={() => setSuccessOpen(false)} sx={{ width: '100%' }}>
          Cliente creado correctamente
        </Alert>
      </Snackbar>
    </>
  );
}