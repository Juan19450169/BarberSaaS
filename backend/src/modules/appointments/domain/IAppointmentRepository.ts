import type { Appointment, AppointmentStatus } from './Appointment';
import type { TimeSlot } from './TimeSlot';

export interface AppointmentFilters {
    readonly from?: Date | undefined;
    readonly to?: Date | undefined;
    readonly status?: AppointmentStatus | undefined;
    readonly barberProfileId?: string | undefined;
    readonly clientId?: string | undefined;
    readonly limit?: number | undefined;
    readonly offset?: number | undefined;
}

export interface IAppointmentRepository {
    /** Persiste la cita. Debe garantizar atomicidad frente a overbooking ( lanza OverbookingException). **/

    create(appointment: Appointment): Promise<Appointment>;

    /** Citas no canceladas del barbero que se solapan con la franja dada.  */

    findOverlapping(
        tenantId: string,
        barberProfileId: string,
        slot: TimeSlot,
        excludeAppointmentId?: string,
    ): Promise<readonly Appointment[]>;

    findById(id: string, tenantId: string): Promise <Appointment | null>;

    findByTenant(tenantId: string, filters: AppointmentFilters): Promise <readonly Appointment[]>;

    /** Lanza AppointmentNotFoundError si la cita no existe en el tenant. */
    updateStatus(id: string, tenantId: string, status: AppointmentStatus): Promise<Appointment>;
}