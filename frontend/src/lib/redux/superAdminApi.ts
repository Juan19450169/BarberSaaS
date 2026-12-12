import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '@/store/store';
import type { SuperAdminProfile } from '@/features/superadmin/superAdminAuthSlice';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export type TenantStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface TenantItem {
    id: string;
    name: string;
    slug: string;
    phone?: string | null;
    status: TenantStatus;
    createdAt?: string;
    updatedAt?: string;
    }

    export interface ListTenantsResponse {
    data: TenantItem[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
    }

    export interface CreateTenantRequest {
    tenantName: string;
    slug: string;
    ownerEmail: string;
    ownerPassword: string;
    }

    export interface CreateTenantResponse {
    tenant: TenantItem;
    owner: {
        id: string;
        email: string;
        role: string;
    };
    }

    export interface SuperAdminLoginRequest {
    email: string;
    password: string;
    }

    export interface SuperAdminRegisterRequest {
    name: string;
    email: string;
    password: string;
    registrationKey: string;
    }

    export const superAdminApi = createApi({
    reducerPath: 'superAdminApi',
    baseQuery: fetchBaseQuery({
        baseUrl: BASE_URL,
        prepareHeaders: (headers, { getState }) => {
        const token = (getState() as RootState).superAdminAuth?.token;
        if (token) {
            headers.set('Authorization', `Bearer ${token}`);
        }
        return headers;
        },
    }),
    tagTypes: ['Tenants'],
    endpoints: (builder) => ({
        superAdminLogin: builder.mutation<
        { token: string; superAdmin: SuperAdminProfile | null },
        SuperAdminLoginRequest
        >({
        query: (body) => ({
            url: '/api/auth/superadmin/login',
            method: 'POST',
            body,
        }),
        transformResponse: (raw: Record<string, unknown>) => {
            const token =
            typeof raw.token === 'string'
                ? raw.token
                : typeof raw.accessToken === 'string'
                ? raw.accessToken
                : '';
            const profile = (raw.superAdmin ?? raw.admin ?? raw.user ?? null) as SuperAdminProfile | null;
            return { token, superAdmin: profile };
        },
        }),

        superAdminRegister: builder.mutation<unknown, SuperAdminRegisterRequest>({
        query: ({ registrationKey, ...body }) => ({
            url: '/api/auth/superadmin/register',
            method: 'POST',
            headers: {
            'x-superadmin-key': registrationKey,
            },
            body,
        }),
        }),

        listTenants: builder.query<ListTenantsResponse, { page?: number; limit?: number } | void>({
        query: (params) => ({
            url: '/api/superadmin/tenants',
            params: {
            page: params?.page ?? 1,
            limit: params?.limit ?? 50,
            },
        }),
        providesTags: ['Tenants'],
        }),

        createTenant: builder.mutation<CreateTenantResponse, CreateTenantRequest>({
        query: (body) => ({
            url: '/api/superadmin/tenants',
            method: 'POST',
            body,
        }),
        invalidatesTags: ['Tenants'],
        }),

        updateTenantStatus: builder.mutation<
        { tenant: TenantItem },
        { id: string; status: TenantStatus }
        >({
        query: ({ id, status }) => ({
            url: `/api/superadmin/tenants/${id}/status`,
            method: 'PATCH',
            body: { status },
        }),
        invalidatesTags: ['Tenants'],
        }),
    }),
    });

    export const {
    useSuperAdminLoginMutation,
    useSuperAdminRegisterMutation,
    useListTenantsQuery,
    useCreateTenantMutation,
    useUpdateTenantStatusMutation,
} = superAdminApi;