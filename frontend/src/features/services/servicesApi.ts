import { staffApi } from '@/lib/redux/staffApi';
import type {
    CreateServiceDto,
    Service,
    UpdateServiceArg,
} from '@/features/services/services.types';



export const serviceApi = staffApi.injectEndpoints({
    endpoints: (builder) => ({
        getServices: builder.query<Service[], void>({
            query: () => '/services',
            providesTags: (result) =>
                result
                ? [
                ...result.map(({ id }) => ({ type: 'Services' as const, id })),
                { type: 'Services', id: 'LIST' },
                ]
            : [{ type: 'Services', id: 'LIST' }],
        }),

        createService: builder.mutation<Service, CreateServiceDto>({
            query: (body) => {
                const { durationMinutes, ...rest } = body;
                return {
                    url: '/services',
                    method: 'POST',
                    body: {
                        ...rest,
                        durationMin: durationMinutes, //Mapeo hacia el back
                    }
                }
            },
            invalidatesTags: [{ type: 'Services', id: 'LIST' }],
        }),

        updateService: builder.mutation<Service, UpdateServiceArg> ({
            query: ( {id, body }) => {
                const { durationMinutes, ...rest } = body;
                return{
                    url: `/services/${id}`,
                    method: 'PUT',
                    body: {
                        ...rest,
                        ...(durationMinutes !== undefined && { durationMin: durationMinutes }),
                    }
                }
            },
            invalidatesTags: (_result, _error, {id}) => [
                {type: 'Services', id},
                {type: 'Services', id: 'LIST'}
            ]
        }),

        toggleServiceState: builder.mutation<Service, { id: string; isActive: boolean }>({
            query: ({ id, isActive }) => ({
                url: `/services/${id}`,
                method: 'PUT',
                body: { isActive }
            }),
            invalidatesTags: (_result, _error, {id} ) => [
                { type: 'Services', id },
                { type: 'Services', id: 'LIST' }
            ]
        })
    })
});

export const {
    useGetServicesQuery,
    useCreateServiceMutation,
    useUpdateServiceMutation,
    useToggleServiceStateMutation,
} = serviceApi;