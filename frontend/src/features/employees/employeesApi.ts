import { staffApi } from '@/lib/redux/staffApi';
import type {
  ApiSuccess,
  BarberProfile,
  BarberScheduleItem,
  CreateEmployeeDto,
  Employee,
  UpdateBarberSchedulesArg,
  UpdateEmployeeStatusArg
} from '@/features/employees/employees.types';

export const employeesApi = staffApi.injectEndpoints({
  endpoints: (builder) => ({
    // Solo OWNER y ADMIN.
    getEmployees: builder.query<Employee[], void>({
      query: () => '/employees',
      transformResponse: (response: ApiSuccess<Employee[]>) => response.data,
      providesTags: ['Employees'],
    }),
    // Cualquier rol autenticado.
    getMyEmployee: builder.query<Employee, void>({
      query: () => '/employees/me',
      transformResponse: (response: ApiSuccess<Employee>) => response.data,
      providesTags: ['Employees'],
    }),
    // OWNER/ADMIN, o el propio usuario (id = userId).
    getEmployeeById: builder.query<Employee, string>({
      query: (userId) => `/employees/${userId}`,
      transformResponse: (response: ApiSuccess<Employee>) => response.data,
      providesTags: ['Employees'],
    }),
    createEmployee: builder.mutation<Employee, CreateEmployeeDto>({
      query: (body) => ({ url: '/employees', method: 'POST', body }),
      transformResponse: (response: ApiSuccess<Employee>) => response.data,
      invalidatesTags: ['Employees'],
    }),
    updateEmployeeStatus: builder.mutation<Employee, UpdateEmployeeStatusArg>({
      query: ({ employeeId, body }) => ({
        url: `/employees/${employeeId}/status`,
        method: 'PATCH',
        body
      }),
      transformResponse: (response: ApiSuccess<Employee>) => response.data,
      invalidatesTags: ['Employees', 'Appointments']
    }),
    // Fuente de los horarios actuales (GET /barbers ya no devuelve email).
    getBarbers: builder.query<BarberProfile[], void>({
      query: () => '/barbers',
      transformResponse: (response: ApiSuccess<BarberProfile[]>) => response.data,
      providesTags: ['Employees'],
    }),
    updateBarberSchedules: builder.mutation<BarberScheduleItem[], UpdateBarberSchedulesArg>({
      query: ({ barberProfileId, body }) => ({
        url: `/barbers/${barberProfileId}/schedules`,
        method: 'PUT',
        body,
      }),
      transformResponse: (response: ApiSuccess<BarberScheduleItem[]>) => response.data,
      invalidatesTags: ['Employees', 'Appointments'],
    }),
  }),
});

export const {
  useGetEmployeesQuery,
  useGetMyEmployeeQuery,
  useGetEmployeeByIdQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeStatusMutation,
  useGetBarbersQuery,
  useUpdateBarberSchedulesMutation,
} = employeesApi;