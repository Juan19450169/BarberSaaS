'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { staffApi } from '@/lib/redux/staffApi';
import { hydrateAuth, logout, readLastTenantId } from '@/features/auth/staffAuthSlice';
import { decodeJwt, isExpired } from '@/features/auth/jwt';
import { canAccess } from '@/features/auth/permissions';

interface SessionGuardProps {
    children: ReactNode;
}

function FullScreenLoader(){
    return (
        <Box sx={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}>
            <CircularProgress />
        </Box>
    )
}

export function SessionGuard ({children}: SessionGuardProps){
    const dispatch = useAppDispatch();
    const router = useRouter();
    const pathname = usePathname();
    const { token, tenantId, user, isHydrated } = useAppSelector((state) => state.staffAuth);
    const [missingTenant, setMissingTenant] = useState(false);

    const claims = useMemo(() => (token ? decodeJwt(token) : null), [token]);
    const hasValidSession = Boolean(token && tenantId && user && claims && !isExpired(claims));
    const hasAccess = user ? canAccess(user.role, pathname) : false;

    useEffect(() => {
        dispatch(hydrateAuth());
    }, [dispatch]);

    useEffect(() => {
        if(!isHydrated)
            return;

        if(!hasValidSession){
            if(token){
                 // Token expirado o inválido: limpia y deja que el siguiente ciclo redirija.
                dispatch(logout());
                return;
            }

            dispatch(staffApi.util.resetApiState());
            const loginTenantId = tenantId ?? readLastTenantId();
            if(loginTenantId){
                router.replace(`/login/${loginTenantId}`);
            } else {
                setMissingTenant(true);
            }
            return;
        }

        if(!hasAccess) {
            router.replace('/forbidden');
        }
    }, [isHydrated, hasValidSession, hasAccess, token, tenantId, pathname, router, dispatch]);

    if(!isHydrated)
        return <FullScreenLoader />;

    if(!hasValidSession){
        return missingTenant ? (
            <Box sx={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', p: 2 }}>
                <Typography variant = "h6" align = "center">
                        Ingresa desde el enlace de tu barbería.
                </Typography>
            </Box>
        ) : (
            <FullScreenLoader />
        );
    }

    if(!hasAccess) 
        return <FullScreenLoader />;

    return <>{children}</>;
}