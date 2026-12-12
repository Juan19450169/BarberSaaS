// src/features/clients/clientsApi.ts
import { staffApi } from '@/lib/redux/staffApi';
import type {
  Client,
  CreateClientDto,
  ListClientsParams,
  UpdateClientStatusDto,
} from '@/features/clients/clients.types';

export const clientsApi = staffApi.injectEndpoints({
  endpoints: (build) => ({
    getClients: build.query<Client[], ListClientsParams | void>({
      query: (params) => {
        const source: ListClientsParams = typeof params === 'object' ? params : {};
        const cleaned: Record<string, string> = {};
        const search = source.search?.trim();
        if (search) cleaned.search = search;
        if (source.status) cleaned.status = source.status;
        return { url: '/clients', method: 'GET', params: cleaned };
      },
      providesTags: ['Clients'],
    }),
    createClient: build.mutation<Client, CreateClientDto>({
      query: (dto) => ({ url: '/clients', method: 'POST', body: dto }),
      invalidatesTags: ['Clients'],
    }),
    updateClientStatus: build.mutation<Client, UpdateClientStatusDto>({
      query: ({ id, status }) => ({
        url: `/clients/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Clients'],
    }),
  }),
});

export const { useGetClientsQuery, useCreateClientMutation, useUpdateClientStatusMutation } =
  clientsApi;