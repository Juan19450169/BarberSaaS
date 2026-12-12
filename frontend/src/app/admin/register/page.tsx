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
    import VpnKeyIcon from '@mui/icons-material/VpnKey';
    import { useSuperAdminRegisterMutation } from '@/lib/redux/superAdminApi';

    export default function SuperAdminRegisterPage() {
    const router = useRouter();
    const [registerAdmin, { isLoading }] = useSuperAdminRegisterMutation();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [registrationKey, setRegistrationKey] = useState('');
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorMsg(null);
        setSuccessMsg(null);
        try {
        await registerAdmin({ name, email, password, registrationKey }).unwrap();
        setSuccessMsg('SuperAdmin creado correctamente. Redirigiendo al login...');
        setTimeout(() => router.push('/admin/login'), 1200);
        } catch (err: unknown) {
        const apiErr = err as { data?: { error?: { message?: string } | string } };
        const msg =
            typeof apiErr?.data?.error === 'string'
            ? apiErr.data.error
            : apiErr?.data?.error?.message ?? 'No se pudo registrar el SuperAdmin.';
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
                    <VpnKeyIcon color="primary" fontSize="large" />
                    <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        Alta de SuperAdmin
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        Requiere llave maestra del servidor
                    </Typography>
                    </Box>
                </Stack>

                {errorMsg && <Alert severity="error">{errorMsg}</Alert>}
                {successMsg && <Alert severity="success">{successMsg}</Alert>}

                <TextField
                    label="Nombre completo"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    fullWidth
                />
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
                <TextField
                    label="Llave de registro (SUPERADMIN_REGISTRATION_KEY)"
                    type="password"
                    value={registrationKey}
                    onChange={(e) => setRegistrationKey(e.target.value)}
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
                    {isLoading ? 'Registrando...' : 'Crear SuperAdmin'}
                </Button>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ textAlign: 'center', display: 'block' }}
                >
                    <Link href="/admin/login">← Volver al inicio de sesión</Link>
                </Typography>
                </Stack>
            </Box>
            </Paper>
        </Container>
        </Box>
    );
}