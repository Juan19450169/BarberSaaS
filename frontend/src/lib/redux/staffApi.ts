import { createApi } from '@reduxjs/toolkit/query/react';
import { createBaseQuery } from '@/lib/redux/baseQuery';

export const staffApi = createApi({
    reducerPath: 'staffApi',
    baseQuery: createBaseQuery(),
    tagTypes: ['Appointments', 'Clients', 'Services', 'Employees', 'Dashboard'],
    endpoints: () => ({}),
});