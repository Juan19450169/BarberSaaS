import { randomUUID } from 'node:crypto';
import { Appointment, AppointmentStatus } from '../../domain/Appointment';
import {
  BarberNotAvailableError,
  ClientNotFoundError,
  OverbookingException,
  ServiceNotAvailableError,
} from '../../domain/AppointmentErrors';
import type { IAppointmentRepository } from '../../domain/IAppointmentRepository';
import { TimeSlot } from '../../domain/TimeSlot';
import type { Clock, IAppointmentLookups } from '../ports/AppointmentPorts';

export interface CreateAppointmentInput {
  readonly tenantId: string;
  readonly clientId: string;
  readonly barberProfileId: string;
  readonly serviceId: string;
  readonly scheduledAt: Date;
  readonly notes?: string | null | undefined;
}

const MS_PER_MINUTE = 60_000;

export class CreateAppointmentUseCase {
  constructor(
    private readonly appointments: IAppointmentRepository,
    private readonly lookups: IAppointmentLookups,
    private readonly clock: Clock = () => new Date(),
  ) {}

  async execute(input: CreateAppointmentInput): Promise<Appointment> {
    const { tenantId, clientId, barberProfileId, serviceId, scheduledAt } = input;

    const [client, barber, service] = await Promise.all([
      this.lookups.findClient(clientId, tenantId),
      this.lookups.findBarber(barberProfileId, tenantId),
      this.lookups.findService(serviceId, tenantId),
    ]);

    if (!client) throw new ClientNotFoundError(clientId);
    if (!barber || !barber.isActive) throw new BarberNotAvailableError(barberProfileId);
    if (!service || !service.isActive) throw new ServiceNotAvailableError(serviceId);

    const timeSlot = TimeSlot.fromStartAndDuration(scheduledAt, service.durationMin);
    const now = this.clock();

    const appointment = new Appointment({
      id: randomUUID(),
      tenantId,
      clientId,
      barberProfileId,
      serviceId,
      timeSlot,
      totalPrice: service.price,
      status: AppointmentStatus.PENDING,
      notes: input.notes ?? null,
      createdAt: now,
      updatedAt: now,
    });

    appointment.assertAdvanceBooking(now);

    const overlapping = await this.appointments.findOverlapping(
      tenantId,
      barberProfileId,
      timeSlot,
    );
    if (overlapping.length > 0) {
      throw new OverbookingException(barberProfileId, timeSlot);
    }

    // El repositorio vuelve a validar el solapamiento dentro de una transacción con lock (race conditions).
    return this.appointments.create(appointment);
  }
}