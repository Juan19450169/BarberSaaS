export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export const APPOINTMENT_STATUSES: readonly AppointmentStatus[] =[ 
    'PENDING',
    'CONFIRMED',
    'COMPLETED',
    'CANCELLED'
] as const;

export interface AppointmentCommission {
    amount: number;
    commissionRate: number;
}

export interface Appointment {
    id: string;
    tenantId: string;
    clientId: string;
    barberProfileId: string;
    serviceId: string;
    scheduledAt: string;
    endsAt: string;
    status: AppointmentStatus;
    totalPrice: number;
    cancelledAt?: string | null;
    createdAt: string;
    updatedAt: string;
}

// El backend devuelve el arreglo directo (sin envoltura `{ data }`)

export type ListAppointmentsResponse = Appointment[];

export interface GetAppointmentsParams {
    status?: AppointmentStatus;
    barberProfileId?: string;
    clientId?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
}

export interface CreateAppointmentDto {
    clientId: string;
    barberProfileId: string;
    serviceId: string;
    scheduledAt: string;
}

export interface CompleteAppointmentResponse {
    appointment: Appointment;
    commission: AppointmentCommission | null;
}

export interface BarberOption {
    id: string;
    label: string;
}

export interface AppointmentFiltersValue {
    status: AppointmentStatus | '';
    barberProfileId: string;
    from: string;
    to: string;
}

