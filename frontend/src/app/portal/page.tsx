'use client';

import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactElement } from 'react';
import { defaultRouteFor, isStaffRole } from '@/features/auth/permissions';
import { hydrateAuth, readLastTenantId } from '@/features/auth/staffAuthSlice';
import { ClientPortalPage } from '@/features/client-portal/components/ClientPortalPage';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

export default function PortalRoute(): ReactElement {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const { user, token, tenantId, isHydrated } = useAppSelector((state) => state.staffAuth);

    useEffect(() => {
        dispatch(hydrateAuth());
    }, [dispatch]);

    useEffect(() => {
        if (!isHydrated) return;

        if (!token || !user) {
        const loginTenantId = tenantId ?? readLastTenantId();
        if (loginTenantId) {
            router.replace(`/login/${loginTenantId}`);
        }
        return;
        }

        if (isStaffRole(user.role)) {
        router.replace(defaultRouteFor(user.role));
        }
    }, [isHydrated, token, user, tenantId, router]);

    if (!isHydrated || !token || !user || user.role !== 'CUSTOMER') {
        return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
            <CircularProgress />
        </Box>
        );
    }

    return <ClientPortalPage />;
    }