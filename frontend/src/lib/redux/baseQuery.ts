import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { logout } from '@/features/auth/staffAuthSlice';
import type { StaffAuthState } from '@/features/auth/auth.types';
import { isRecord } from '@/features/auth/jwt';

interface StaffAuthRootState {
    staffAuth: StaffAuthState;
}

export interface ParseApiError {
    status: number | null;
    code: string | null;
    message?: string;
}

const LOGIN_ENDPOINT = 'login';

export const parseApiError = (error: unknown): ParseApiError | null => {
    if (!isRecord(error)) return null;

    const { status, data } = error;

    const parsedStatus =
    typeof status === 'number'
        ? status
        : typeof status === 'string'
        ? parseInt(status, 10)
        : null;

    let code: string | null = null;
    let message: string | undefined = undefined;

    if (isRecord(data) && isRecord(data.error)) {
    if (typeof data.error.code === 'string') {
        code = data.error.code;
    }
    if (typeof data.error.message === 'string') {
        message = data.error.message;
    }
}

  // CORREGIDO: Retorna el objeto real en lugar de return null
    return { status: parsedStatus, code, message };
};

const isSessionError = (error: unknown): boolean => {
    const parsed = parseApiError(error);
    if (!parsed) return false;

    return (
        (parsed.status === 401 &&
            (parsed.code === 'TOKEN_EXPIRED' || parsed.code === 'INVALID_TOKEN')) ||
        (parsed.status === 403 &&
            (parsed.code === 'TENANT_MISMATCH' ||
                parsed.code === 'TENANT_NOT_ACTIVE' ||
                parsed.code === 'USER_NOT_ACTIVE'))
    );
};

export const createBaseQuery = (): BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> => {
    const rawBaseQuery = fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api',
    prepareHeaders: (headers, { getState }) => {
        const { token, tenantId } = (getState() as StaffAuthRootState).staffAuth;

      // Respeta headers explícitos (login envía x-tenant-id antes de existir sesión)
        if (token && !headers.has('authorization')) {
        headers.set('authorization', `Bearer ${token}`);
        }

        if (tenantId && !headers.has('x-tenant-id')) {
        headers.set('x-tenant-id', tenantId);
        }

        return headers;
    },
    });

    return async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);

    if (result.error && api.endpoint !== LOGIN_ENDPOINT && isSessionError(result.error)) {
        api.dispatch(logout());
    }

    return result;
};
};