'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
    Alert,
    AppBar,
    Box,
    Button,
    Chip,
    CircularProgress,
    Container,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    MenuItem,
    Paper,
    Select,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Toolbar,
    Tooltip,
    Typography,
    } from '@mui/material';
    import AddBusinessIcon from '@mui/icons-material/AddBusiness';
    import ContentCopyIcon from '@mui/icons-material/ContentCopy';
    import LogoutIcon from '@mui/icons-material/Logout';
    import StorefrontIcon from '@mui/icons-material/Storefront';
    import { useAppDispatch, useAppSelector } from '@/store/hooks';
    import { clearSuperAdminCredentials } from '@/features/superadmin/superAdminAuthSlice';
    import {
    useCreateTenantMutation,
    useListTenantsQuery,
    useUpdateTenantStatusMutation,
    type TenantStatus,
    } from '@/lib/redux/superAdminApi';

    const STATUS_META: Record<
    TenantStatus,
    { label: string; color: 'success' | 'default' | 'error' }
    > = {
    ACTIVE: { label: 'Activa', color: 'success' },
    INACTIVE: { label: 'Inactiva', color: 'default' },
    SUSPENDED: { label: 'Suspendida', color: 'error' },
    };

    function slugify(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    function extractErrorMessage(err: unknown, fallback: string): string {
    const apiErr = err as {
        data?: { error?: string | { message?: string }; message?: string };
    };
    const rawError = apiErr?.data?.error;
    if (typeof rawError === 'string' && rawError.trim() !== '') {
        return rawError;
    }
    if (rawError && typeof rawError === 'object' && typeof rawError.message === 'string') {
        return rawError.message;
    }
    if (typeof apiErr?.data?.message === 'string') {
        return apiErr.data.message;
    }
    return fallback;
    }

    function isUnauthorizedError(err: unknown): boolean {
    return (err as { status?: number })?.status === 401;
}

    export default function SuperAdminTenantsPage() {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const { token, admin } = useAppSelector((s) => s.superAdminAuth);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        setHydrated(true);
    }, []);

    useEffect(() => {
        if (hydrated && !token) {
        router.replace('/admin/login');
        }
    }, [hydrated, token, router]);

    const { data, isLoading, isError, refetch } = useListTenantsQuery(
        { page: 1, limit: 100 },
        { skip: !token },
    );
    const [createTenant, { isLoading: isCreating }] = useCreateTenantMutation();
    const [updateStatus, { isLoading: isUpdating }] = useUpdateTenantStatusMutation();

    const [openCreate, setOpenCreate] = useState(false);
    const [tenantName, setTenantName] = useState('');
    const [slug, setSlug] = useState('');
    const [slugEdited, setSlugEdited] = useState(false);
    const [ownerEmail, setOwnerEmail] = useState('');
    const [ownerPassword, setOwnerPassword] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    if (!hydrated || !token) {
        return (
        <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
            <CircularProgress />
        </Box>
        );
    }

    const handleNameChange = (value: string) => {
        setTenantName(value);
        if (!slugEdited) {
        setSlug(slugify(value));
        }
    };

    const handleCreateSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    try {
        const created = await createTenant({
            tenantName: tenantName.trim(),
            slug: slug.trim(),
            ownerEmail: ownerEmail.trim(),
            ownerPassword,
        }).unwrap();
        setOpenCreate(false);
        setTenantName('');
        setSlug('');
        setSlugEdited(false);
        setOwnerEmail('');
        setOwnerPassword('');
        setFeedback(
            `Barbería "${created.tenant.name}" creada. ID de Tenant: ${created.tenant.id}`,
        );
        } catch (err: unknown) {
        if (isUnauthorizedError(err)) {
            dispatch(clearSuperAdminCredentials());
            router.replace('/admin/login');
            return;
        }
        setFormError(extractErrorMessage(err, 'No se pudo crear la barbería.'));
        }
    };

    const handleStatusChange = async (id: string, status: TenantStatus) => {
        setFeedback(null);
        try {
        await updateStatus({ id, status }).unwrap();
        setFeedback(`Estado actualizado a ${STATUS_META[status].label}.`);
        } catch (err: unknown) {
        if (isUnauthorizedError(err)) {
            dispatch(clearSuperAdminCredentials());
            router.replace('/admin/login');
            return;
        }
        setFeedback(extractErrorMessage(err, 'Error al actualizar el estado.'));
        }
    };

    const handleCopy = (value: string, label: string) => {
        navigator.clipboard.writeText(value);
        setFeedback(`${label} copiado al portapapeles.`);
    };

    const handleLogout = () => {
        dispatch(clearSuperAdminCredentials());
        router.replace('/admin/login');
    };

    const tenants = data?.data ?? [];

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }}>
        <AppBar position="static" sx={{ bgcolor: '#0f172a' }}>
            <Toolbar>
            <StorefrontIcon sx={{ mr: 1.5 }} />
            <Typography variant="h6" sx={{ fontWeight: 700, flexGrow: 1 }}>
                BarberSaaS · SuperAdmin
            </Typography>
            {admin?.email && (
                <Typography variant="body2" sx={{ mr: 2, opacity: 0.85 }}>
                {admin.email}
                </Typography>
            )}
            <Button color="inherit" startIcon={<LogoutIcon />} onClick={handleLogout}>
                Salir
            </Button>
            </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', sm: 'center' },
                mb: 3,
            }}
            >
            <Box>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>
                Barberías registradas (Tenants)
                </Typography>
                <Typography variant="body2" color="text.secondary">
                Crea nuevas barberías con su cuenta de propietario y controla su acceso a la plataforma.
                </Typography>
            </Box>
            <Button
                variant="contained"
                startIcon={<AddBusinessIcon />}
                onClick={() => setOpenCreate(true)}
                size="large"
            >
                Nueva Barbería
            </Button>
            </Stack>

            {feedback && (
            <Alert severity="info" onClose={() => setFeedback(null)} sx={{ mb: 2 }}>
                {feedback}
            </Alert>
            )}

            {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                <CircularProgress />
            </Box>
            ) : isError ? (
            <Alert
                severity="error"
                action={
                <Button color="inherit" size="small" onClick={() => refetch()}>
                    Reintentar
                </Button>
                }
            >
                No se pudieron cargar los tenants. Verifica que tu sesión siga vigente.
            </Alert>
            ) : (
            <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
                <Table>
                <TableHead>
                    <TableRow sx={{ bgcolor: '#f1f5f9' }}>
                    <TableCell>
                        <strong>Barbería</strong>
                    </TableCell>
                    <TableCell>
                        <strong>Slug</strong>
                    </TableCell>
                    <TableCell>
                        <strong>Tenant ID (x-tenant-id)</strong>
                    </TableCell>
                    <TableCell>
                        <strong>Estado</strong>
                    </TableCell>
                    <TableCell align="right">
                        <strong>Cambiar estado</strong>
                    </TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {tenants.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        Aún no hay barberías registradas. Crea la primera con &quot;Nueva Barbería&quot;.
                        </TableCell>
                    </TableRow>
                    ) : (
                    tenants.map((tenant) => (
                        <TableRow key={tenant.id} hover>
                        <TableCell>
                            <Typography sx={{ fontWeight: 600 }}>{tenant.name}</Typography>
                        </TableCell>
                        <TableCell>
                            <code>{tenant.slug}</code>
                        </TableCell>
                        <TableCell>
                            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                            <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                                {tenant.id}
                            </Typography>
                            <Tooltip title="Copiar Tenant ID">
                                <IconButton
                                size="small"
                                onClick={() => handleCopy(tenant.id, 'Tenant ID')}
                                >
                                <ContentCopyIcon fontSize="inherit" />
                                </IconButton>
                            </Tooltip>
                            </Stack>
                        </TableCell>
                        <TableCell>
                            <Chip
                            label={STATUS_META[tenant.status].label}
                            color={STATUS_META[tenant.status].color}
                            size="small"
                            />
                        </TableCell>
                        <TableCell align="right">
                            <Select
                            size="small"
                            value={tenant.status}
                            disabled={isUpdating}
                            onChange={(e) =>
                                handleStatusChange(tenant.id, e.target.value as TenantStatus)
                            }
                            sx={{ minWidth: 145 }}
                            >
                            <MenuItem value="ACTIVE">Activa</MenuItem>
                            <MenuItem value="INACTIVE">Inactiva</MenuItem>
                            <MenuItem value="SUSPENDED">Suspendida</MenuItem>
                            </Select>
                        </TableCell>
                        </TableRow>
                    ))
                    )}
                </TableBody>
                </Table>
            </TableContainer>
            )}
        </Container>

        <Dialog open={openCreate} onClose={() => setOpenCreate(false)} maxWidth="sm" fullWidth>
            <Box component="form" onSubmit={handleCreateSubmit}>
            <DialogTitle>Registrar nueva barbería (Tenant)</DialogTitle>
            <DialogContent>
                <Stack spacing={2.5} sx={{ mt: 1 }}>
                {formError && <Alert severity="error">{formError}</Alert>}
                <TextField
                    label="Nombre de la barbería"
                    placeholder="Ej. Barbería El Clásico"
                    value={tenantName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                    fullWidth
                />
                <TextField
                    label="Slug único (URL / identificador)"
                    placeholder="ej. barberia-el-clasico"
                    value={slug}
                    onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(e.target.value);
                    }}
                    helperText="Se usará para identificar la barbería en el login."
                    required
                    fullWidth
                />
                <TextField
                    label="Correo del propietario (OWNER)"
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    required
                    fullWidth
                />
                <TextField
                    label="Contraseña inicial del propietario"
                    type="password"
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    required
                    fullWidth
                />
                </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button onClick={() => setOpenCreate(false)}>Cancelar</Button>
                <Button type="submit" variant="contained" disabled={isCreating}>
                {isCreating ? 'Creando...' : 'Crear barbería'}
                </Button>
            </DialogActions>
            </Box>
        </Dialog>
        </Box>
    );
    }