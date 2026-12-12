import { parseApiError } from "../../lib/redux/baseQuery";
import type { Appointment, AppointmentStatus } from "./appointments.types";

export const MIN_BOOKING_ADVANCE_MINUTES = 30;
export const MIN_CANCELLATION_ADVANCE_MINUTES = 60;

const APPOINTMENT_ERROR_MESSAGES: Readonly<Record<string, string>> = {
    OVERBOOKING: 'El barbero ya tiene una cita en ese horario.',
    INVALID_STATUS_TRANSITION: 'La cita no puede cambiar a ese estado.',
    ADVANCE_BOOKING: 'La cita debe agendarse con al menos 30 minutos de anticipación.',
    CANCELLATION_TIME: 'Solo se puede cancelar con al menos 1 hora de anticipación.',
    INVALID_TIME_SLOT: 'El horario seleccionado no es válido.',
    INVALID_REQUEST: 'Los datos enviados no son válidos.',
    APPOINTMENT_FORBIDDEN: 'No tienes permisos para realizar esta acción sobre la cita.',
    APPOINTMENT_NOT_FOUND: 'La cita no existe.',
    CLIENT_NOT_FOUND: 'El cliente no existe.',
    BARBER_NOT_AVAILABLE: 'El barbero no está disponible en ese horario.',
    SERVICE_NOT_AVAILABLE: 'El servicio no está disponible.',
    INVALID_COMMISSION_RATE: 'La tasa de comisión del barbero no es válida.',
    INTERNAL_ERROR: 'Error interno del servidor. Intenta de nuevo más tarde.',
};

export function mapAppointmentError(error: unknown): string{
    const parsed = parseApiError(error);
    if(!parsed){
        return 'Ocurrio un error inesperado. Intenta de nuevo';
    }
    const mapped = parsed.code ? APPOINTMENT_ERROR_MESSAGES[parsed.code] : undefined;
    return mapped ?? parsed.message ?? 'Ocurrio un error inesperado. Intente de nuevo,';  
}

const mxnFormatter = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export function formatMXN(value: number): string {
    return mxnFormatter.format(value);
}

const dateTimeFormatter = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short'
});

export function formatDateTime(value: Date | string): string {
    const date = typeof value === 'string' ? new Date(value) : value;
    return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date);
}

export function minutesUntil(iso: string, now: number = Date.now()): number {
    return (new Date(iso).getTime() - now) / 60000;
}

export function isCancellableStatus(status: AppointmentStatus): boolean {
    return status === 'PENDING' || status === 'CONFIRMED';
}

export function isCompletableStatus(status: AppointmentStatus): boolean {
    return status === 'PENDING' || status === 'CONFIRMED';
}

export function canCancelNow(status: AppointmentStatus, scheduledAt: string): boolean {
    return isCancellableStatus(status) && minutesUntil(scheduledAt) >= MIN_CANCELLATION_ADVANCE_MINUTES;
}

