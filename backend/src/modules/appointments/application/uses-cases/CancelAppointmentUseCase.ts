import type { Appointment } from '../../domain/Appointment';
import { AppointmentStatus } from '../../domain/Appointment';
import {
  AppointmentForbiddenError,
  AppointmentNotFoundError,
} from '../../domain/AppointmentErrors';
import type { IAppointmentRepository } from '../../domain/IAppointmentRepository';
import type { Clock } from '../ports/AppointmentPorts';

export interface CancelAppointmentInput {
  readonly tenantId: string;
  readonly appointmentId: string;
  /** Si se informa (rol CUSTOMER), la cita debe pertenecer a ese cliente. */
  readonly actorClientId?: string | undefined;
}

export class CancelAppointmentUseCase {
  constructor(
    private readonly appointments: IAppointmentRepository,
    private readonly clock: Clock = () => new Date(),
  ) {}

  async execute(input: CancelAppointmentInput): Promise<Appointment> {
    const appointment = await this.appointments.findById(input.appointmentId, input.tenantId);
    if (!appointment) throw new AppointmentNotFoundError(input.appointmentId);

    if (input.actorClientId !== undefined && appointment.clientId !== input.actorClientId) {
      throw new AppointmentForbiddenError();
    }

    appointment.cancel(this.clock());

    // Al quedar CANCELLED, la franja deja de contar en findOverlapping (libera el horario).
    return this.appointments.updateStatus(
      appointment.id,
      appointment.tenantId,
      AppointmentStatus.CANCELLED,
    );
  }
}