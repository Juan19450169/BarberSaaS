'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Box, Button, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { hydrateAuth, readLastTenantId } from '@/features/auth/staffAuthSlice';
import { defaultRouteFor, isStaffRole } from '@/features/auth/permissions';

export function ForbiddenView() {
    const dispatch = useAppDispatch();
    const { user, tenantId, isHydrated } = useAppSelector((state) => state.staffAuth);

    useEffect(() => {
        dispatch(hydrateAuth());
    }, [dispatch]);

    let href: string | null = null;
    if (isHydrated) {
        if (user) {
        href = isStaffRole(user.role) ? defaultRouteFor(user.role) : '/portal';
        } else {
        const loginTenantId = tenantId ?? readLastTenantId();
        href = loginTenantId ? `/login/${loginTenantId}` : null;
        }
    }

    return (
        <Box
        sx={{
            display: 'flex',
            minHeight: '100vh',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            p: 2,
        }}
        >
        <Typography variant="h3" component="h1">
            403
        </Typography>
        <Typography color="text.secondary" align="center">
            No tienes permisos para acceder a esta sección.
        </Typography>
        {href && (
            <Button component={Link} href={href} variant="contained">
            {user ? 'Volver al inicio' : 'Ir al inicio de sesión'}
            </Button>
        )}
        </Box>
    );
    }