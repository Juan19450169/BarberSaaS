'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useAppSelector } from '@/store/hooks';
import { useCreateEmployeeMutation } from '@/features/employees/employeesApi';
import {
  ROLE_LABELS,
  getCreatableRoles,
  type CreateEmployeeDto,
} from '@/features/employees/employees.types';
import { parseApiError } from '../../lib/redux/baseQuery';

const employeeFormSchema = z.object({
  email: z.string().trim().min(1, 'El email es obligatorio').email('Email inválido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
  fullName: z
    .string()
    .trim()
    .min(1, 'El nombre es obligatorio')
    .max(120, 'Máximo 120 caracteres'),
  role: z.enum(['ADMIN', 'RECEPTIONIST', 'BARBER']),
  bio: z.string().trim().max(500, 'Máximo 500 caracteres').optional(),
  specialties: z.array(z.string().trim().min(1)),
  commissionRate: z
    .number({ message: 'Ingresa un porcentaje válido' })
    .min(0, 'Mínimo 0')
    .max(100, 'Máximo 100'),
});

type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

const DEFAULT_VALUES: EmployeeFormValues = {
  email: '',
  password: '',
  fullName: '',
  role: 'BARBER',
  bio: '',
  specialties: [],
  commissionRate: 0,
};

const NO_OPTIONS: string[] = [];

interface EmployeeFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function EmployeeForm({ open, onClose, onSuccess }: EmployeeFormProps) {
  const currentRole = useAppSelector((state) => state.staffAuth.user?.role);
  const creatableRoles = getCreatableRoles(currentRole);

  const [serverError, setServerError] = useState<string | null>(null);
  const [createEmployee, { isLoading }] = useCreateEmployeeMutation();

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const selectedRole = useWatch({ control, name: 'role' });
  const isBarber = selectedRole === 'BARBER';

  useEffect(() => {
    reset(DEFAULT_VALUES);
    setServerError(null);
  }, [open, reset]);

  const onSubmit = async (values: EmployeeFormValues): Promise<void> => {
    setServerError(null);
    const body: CreateEmployeeDto = {
      email: values.email,
      password: values.password,
      fullName: values.fullName,
      role: values.role,
      barber:
        values.role === 'BARBER'
          ? {
              bio: values.bio ? values.bio : null,
              specialties: values.specialties,
              commissionRate: values.commissionRate,
            }
          : null,
    };

    try {
      await createEmployee(body).unwrap();
      onSuccess('Empleado creado');
      onClose();
    } catch (error: unknown) {
      const parsed = parseApiError(error);
      if (parsed?.code === 'USER_ALREADY_EXISTS' || parsed?.code === 'EMAIL_ALREADY_EXISTS') {
        setError('email', { type: 'server', message: 'Este email ya existe en la barbería' });
      } else {
        setServerError(parsed?.message ?? 'Ocurrió un error inesperado al crear el empleado.');
      }
    }
  };

  return (
    <Dialog
      open={open}
      onClose={isLoading ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="employee-form-title"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle id="employee-form-title">Nuevo empleado</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <Controller
              name="fullName"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Nombre completo"
                  required
                  autoFocus
                  error={Boolean(errors.fullName)}
                  helperText={errors.fullName?.message}
                />
              )}
            />
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  type="email"
                  label="Email"
                  required
                  autoComplete="off"
                  error={Boolean(errors.email)}
                  helperText={errors.email?.message}
                />
              )}
            />
            <Controller
              name="password"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  type="password"
                  label="Contraseña"
                  required
                  autoComplete="new-password"
                  error={Boolean(errors.password)}
                  helperText={errors.password?.message ?? 'Mínimo 8 caracteres'}
                />
              )}
            />
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Rol"
                  required
                  error={Boolean(errors.role)}
                  helperText={errors.role?.message}
                >
                  {creatableRoles.map((role) => (
                    <MenuItem key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            {isBarber && (
              <>
                <Typography variant="subtitle2" component="h3">
                  Datos de barbero
                </Typography>
                <Controller
                  name="bio"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      name={field.name}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      inputRef={field.ref}
                      label="Biografía"
                      multiline
                      minRows={2}
                      error={Boolean(errors.bio)}
                      helperText={errors.bio?.message}
                    />
                  )}
                />
                <Controller
                  name="specialties"
                  control={control}
                  render={({ field }) => (
                    <Autocomplete<string, true, false, true>
                      multiple
                      freeSolo
                      options={NO_OPTIONS}
                      value={field.value}
                      onChange={(_event, value) =>
                        field.onChange(value.map((item) => item.trim()).filter((item) => item.length > 0))
                      }
                      onBlur={field.onBlur}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Especialidades"
                          helperText={errors.specialties?.message ?? 'Escribe y presiona Enter'}
                          error={Boolean(errors.specialties)}
                        />
                      )}
                    />
                  )}
                />
                <Controller
                  name="commissionRate"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      name={field.name}
                      type="number"
                      label="Comisión (%)"
                      value={Number.isNaN(field.value) ? '' : field.value}
                      onChange={(event) =>
                        field.onChange(event.target.value === '' ? Number.NaN : Number(event.target.value))
                      }
                      onBlur={field.onBlur}
                      inputRef={field.ref}
                      slotProps={{
                        htmlInput: {
                        min: 0,
                        max: 100,
                        step: 0.01,
                        },
                    }}
                      error={Boolean(errors.commissionRate)}
                      helperText={errors.commissionRate?.message}
                    />
                  )}
                />
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isLoading}>
            {isLoading ? 'Guardando…' : 'Crear empleado'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}