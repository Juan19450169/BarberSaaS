'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { useAppDispatch } from '@/store/hooks';
import { useLoginMutation } from '@/features/auth/authApi';
import { setCredentials } from '@/features/auth/staffAuthSlice';
import { decodeJwt } from '@/features/auth/jwt';
import { canAccess, defaultRouteFor, isStaffRole } from '@/features/auth/permissions';
import { parseApiError } from '@/lib/redux/baseQuery';

const MAX_PASSWORD_BYTES = 72;

const loginSchema = z.object({
    email: z.string().trim().min(1, 'Ingresa tu correo').email('Correo inválido'),
    password: z
    .string()
    .min(8, 'Mínimo 8 caracteres')
    .refine(
        (value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES,
        'Máximo 72 bytes',
    ),
});

type LoginValues = z.infer<typeof loginSchema>;

interface LoginFormProps {
    tenantId: string;
}

const MESSAGES = {
    invalidCredentials: 'Correo o contraseña incorrectos',
    inactive: 'Tu cuenta está inactiva, contacta al administrador',
    tenantInactive: 'Esta barbería se encuentra suspendida o inactiva',
    tenantNotFound: 'La barbería indicada no existe',
    badRequest: 'Revisa los datos ingresados',
    server: 'No pudimos conectar con el servidor, intenta de nuevo',
    noAccess: 'No tienes acceso al panel de personal',
} as const;

const resolveErrorMessage = (error: unknown): string => {
    const parsed = parseApiError(error);

    if (parsed?.status === 401 && parsed.code === 'INVALID_CREDENTIALS') return MESSAGES.invalidCredentials;
    if (parsed?.status === 403 && parsed.code === 'USER_NOT_ACTIVE') return MESSAGES.inactive;
    if (parsed?.status === 403 && parsed.code === 'TENANT_NOT_ACTIVE') return MESSAGES.tenantInactive;
    if (parsed?.status === 404 && parsed.code === 'TENANT_NOT_FOUND') return MESSAGES.tenantNotFound;
    if (parsed?.status === 400) return MESSAGES.badRequest;

    return MESSAGES.server;
};

// TODO: reemplazar por el nombre real cuando exista GET /api/auth/me.
const fullNameFromEmail = (email: string): string => {
    const [localPart] = email.split('@');
    return localPart && localPart.length > 0 ? localPart : email;
};

export function LoginForm({ tenantId }: LoginFormProps) {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const [login, { isLoading }] = useLoginMutation();
    const [formError, setFormError] = useState<string | null>(null);

    const {
    register,
    handleSubmit,
    formState: { errors },
    } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    });

    const { ref: emailRef, ...emailField } = register('email');
    const { ref: passwordRef, ...passwordField } = register('password');

    const onSubmit = async (values: LoginValues): Promise<void> => {
    setFormError(null);
    const email = values.email.trim().toLowerCase();

    try {
        const { accessToken } = await login({ tenantId, email, password: values.password }).unwrap();

        const claims = decodeJwt(accessToken);
        if (!claims) {
        setFormError(MESSAGES.server);
        return;
        }

        const role = claims.role;

        if (role === 'CUSTOMER') {
            dispatch(
                setCredentials({
                    token: accessToken,
                    tenantId: claims.tenantId,
                    user: { id: claims.sub, email, fullName: fullNameFromEmail(email), role },
                }),
            );
            router.replace('/portal');
            return;
        }

        if (!isStaffRole(role) || !canAccess(role, defaultRouteFor(role))) {
            setFormError(MESSAGES.noAccess);
            return;
        }

        dispatch(
            setCredentials({
                token: accessToken,
                tenantId: claims.tenantId,
                user: { id: claims.sub, email, fullName: fullNameFromEmail(email), role },
            }),
        );
        router.replace(defaultRouteFor(role));
    } catch (error) {
        setFormError(resolveErrorMessage(error));
    }
};

    return (
    <Box sx={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', p: 2 }}>
        <Paper elevation={3} sx={{ width: '100%', maxWidth: 400, p: 4 }}>
        <Stack component="form" spacing={2} noValidate onSubmit={handleSubmit(onSubmit)}>
            <Typography variant="h5" component="h1">
            Iniciar sesión
            </Typography>

            {formError && <Alert severity="error">{formError}</Alert>}

        <TextField
            {...emailField}
            inputRef={emailRef}
            label="Correo"
            type="email"
            autoComplete="email"
            fullWidth
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
        />
        <TextField
            {...passwordField}
            inputRef={passwordRef}
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            fullWidth
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
        />

        <Button type="submit" variant="contained" size="large" disabled={isLoading}>
            {isLoading ? 'Ingresando…' : 'Ingresar'}
            </Button>
        </Stack>
    </Paper>
    </Box>
);
}