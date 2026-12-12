import { staffApi } from "../../lib/redux/staffApi";
import type {
    Appointment,
    CompleteAppointmentResponse,
    CreateAppointmentDto,
    GetAppointmentsParams,
    ListAppointmentsResponse
} from './appointments.types';

function cleanParams(params: GetAppointmentsParams): Record<string, string | number> {
    const result: Record<string, string | number> ={};
    for(const [key, value] of Object.entries(params)) {
        if(value === undefined || value === null || value === ''){
            continue;
        }
        result[key] = value;
    }
    return result;
}

export const appointmentsApi = staffApi.injectEndpoints({
    endpoints: (builder) => ({
        getAppointments: builder.query<ListAppointmentsResponse, GetAppointmentsParams>({
            query: (params) => ({
                url: '/appointments',
                method: 'GET',
                params: cleanParams(params)
            }),
            providesTags: ['Appointments']
        }),
        createAppointment: builder.mutation<Appointment, CreateAppointmentDto>({
            query: (body) => ({
                url: '/appointments',
                method: 'POST',
                body
            }),
            invalidatesTags: ['Appointments']
        }),
        cancelAppointment: builder.mutation<Appointment, string>({
            query: (id) => ({
                url: `/appointments/${id}/cancel`,
                method: 'PATCH'
            }),
            invalidatesTags: ['Appointments']
        }),
        completeAppointment: builder.mutation<CompleteAppointmentResponse, string>({
            query: (id) => ({
                url: `/appointments/${id}/complete`,
                method: 'PATCH'
            }),
            invalidatesTags: ['Appointments']
        })
    }),
    overrideExisting: false
});

export const {
    useGetAppointmentsQuery,
    useCreateAppointmentMutation,
    useCancelAppointmentMutation,
    useCompleteAppointmentMutation
} = appointmentsApi;