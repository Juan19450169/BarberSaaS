import { staffApi } from '@/lib/redux/staffApi';
import type { LoginArgs, LoginResponse } from '@/features/auth/auth.types';

export const authApi = staffApi.injectEndpoints({
    endpoints: (build) => ({
        login: build.mutation<LoginResponse, LoginArgs>({
        query: ({ tenantId, email, password }) => ({
        url: '/auth/login',
        method: 'POST',
        headers: { 'x-tenant-id': tenantId },
        body: { email, password },
        }),
    }),
    }),
});

export const { useLoginMutation } = authApi;