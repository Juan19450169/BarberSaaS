'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    Alert,
    Box,
    Button,
    Container,
    Paper,
    Stack,
    TextField,
    Typography,
    } from '@mui/material';
    import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
    import { useAppDispatch } from '@/store/hooks';
    import { useSuperAdminLoginMutation } from '@/lib/redux/superAdminApi';
    import { setSuperAdminCredentials } from '@/features/superadmin/superAdminAuthSlice';

    export default function SuperAdminLoginPage() {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const [login, { isLoading }] = useSuperAdminLoginMutation();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorMsg(null);
        try {
        const res = await login({ email, password }).unwrap();
        if (!res.token) {
            setErrorMsg('El servidor no devolvió un token válido.');
            return;
        }
        dispatch(setSuperAdminCredentials({ token: res.token, admin: res.superAdmin }));
        router.replace('/admin/tenants');
        } catch (err: unknown) {
        const apiErr = err as { data?: { error?: { message?: string } | string } };
        const msg =
            typeof apiErr?.data?.error === 'string'
            ? apiErr.data.error
            : apiErr?.data?.error?.message ?? 'Credenciales inválidas de SuperAdmin.';
        setErrorMsg(msg);
        }
    };

    return (
        <Box
        sx={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            bgcolor: '#0f172a',
            py: 4,
        }}
        >
        <Container maxWidth="xs">
            <Paper elevation={6} sx={{ p: 4, borderRadius: 3 }}>
            <Box component="form" onSubmit={handleSubmit}>
                <Stack spacing={2.5}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <AdminPanelSettingsIcon color="primary" fontSize="large" />
                    <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        SuperAdmin · BarberSaaS
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        Consola global de administración de barberías
                    </Typography>
                    </Box>
                </Stack>

                {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

                <TextField
                    label="Correo electrónico"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    fullWidth
                />
                <TextField
                    label="Contraseña"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    fullWidth
                />

                <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={isLoading}
                    fullWidth
                >
                    {isLoading ? 'Verificando...' : 'Ingresar a consola'}
                </Button>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ textAlign: 'center', display: 'block' }}
                >
                    ¿Alta inicial de administrador?{' '}
                    <Link href="/admin/register" style={{ fontWeight: 600 }}>
                    Registrar SuperAdmin
                    </Link>
                </Typography>
                </Stack>
            </Box>
            </Paper>
        </Container>
        </Box>
    );
}