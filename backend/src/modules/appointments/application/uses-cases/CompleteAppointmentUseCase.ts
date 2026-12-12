import type { Appointment } from '../../domain/Appointment';
import { AppointmentStatus } from '../../domain/Appointment';
import {
    AppointmentNotFoundError,
    BarberNotAvailableError,
} from '../../domain/AppointmentErrors';
import type { IAppointmentRepository } from '../../domain/IAppointmentRepository';
import type { IAppointmentLookups } from '../ports/AppointmentPorts';

export interface CompleteAppointmentInput {
    readonly tenantId: string;
    readonly appointmentId: string;
}

export interface BarberCommission {
    readonly barberProfileId: string;
    readonly commissionRate: number;
    readonly totalPrice: number;
    readonly amount: number;
}

export interface CompleteAppointmentResult {
    readonly appointment: Appointment;
    readonly commission: BarberCommission;
}

export class CompleteAppointmentUseCase {
    constructor(
    private readonly appointments: IAppointmentRepository,
    private readonly lookups: IAppointmentLookups,
    ) {}

    async execute(input: CompleteAppointmentInput): Promise<CompleteAppointmentResult> {
    const appointment = await this.appointments.findById(input.appointmentId, input.tenantId);
    if (!appointment) throw new AppointmentNotFoundError(input.appointmentId);

    // No exige barbero activo: una cita ya realizada debe poder cerrarse aunque el barbero se desactive.
    const barber = await this.lookups.findBarber(appointment.barberProfileId, input.tenantId);
    if (!barber) throw new BarberNotAvailableError(appointment.barberProfileId);

    appointment.complete();
    const amount = appointment.calculateCommission(barber.commissionRate);

    const updated = await this.appointments.updateStatus(
        appointment.id,
        appointment.tenantId,
        AppointmentStatus.COMPLETED,
    );

    return {
        appointment: updated,
        commission: {
        barberProfileId: barber.id,
        commissionRate: barber.commissionRate,
        totalPrice: updated.totalPrice,
        amount,
        },
    };
    }
}