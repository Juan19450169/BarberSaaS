import type { TimeSlot } from './TimeSlot';

export type AppointmentErrorCode =
  | 'OVERBOOKING'
  | 'ADVANCE_BOOKING'
  | 'CANCELLATION_TIME'
  | 'INVALID_TIME_SLOT'
  | 'INVALID_STATUS_TRANSITION'
  | 'INVALID_REQUEST'
  | 'INVALID_COMMISSION_RATE'
  | 'APPOINTMENT_NOT_FOUND'
  | 'APPOINTMENT_FORBIDDEN'
  | 'CLIENT_NOT_FOUND'
  | 'BARBER_NOT_AVAILABLE'
  | 'SERVICE_NOT_AVAILABLE';

export abstract class AppointmentDomainError extends Error {
  abstract readonly code: AppointmentErrorCode;

  protected constructor(message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class OverbookingException extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'OVERBOOKING';

  constructor(
    readonly barberProfileId: string,
    slot: TimeSlot,
  ) {
    super(
      `El barbero ${barberProfileId} ya tiene una cita entre ${slot.startAt.toISOString()} y ${slot.endAt.toISOString()}`,
    );
  }
}

export class AppointmentAdvanceBookingError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'ADVANCE_BOOKING';

  constructor(readonly minMinutes: number) {
    super(`La cita debe agendarse con al menos ${minMinutes} minutos de anticipación`);
  }
}

export class AppointmentCancellationTimeError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'CANCELLATION_TIME';

  constructor(readonly minMinutes: number) {
    super(`La cita solo puede cancelarse con al menos ${minMinutes} minutos de anticipación`);
  }
}

export class InvalidTimeSlotError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'INVALID_TIME_SLOT';

  constructor(reason: string) {
    super(`Franja horaria inválida: ${reason}`);
  }
}

export class InvalidAppointmentStatusTransitionError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'INVALID_STATUS_TRANSITION';

  constructor(
    readonly from: string,
    readonly to: string,
  ) {
    super(`Transición de estado no permitida: ${from} -> ${to}`);
  }
}

export class InvalidAppointmentRequestError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'INVALID_REQUEST';

  constructor(reason: string) {
    super(reason);
  }
}

export class InvalidCommissionRateError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'INVALID_COMMISSION_RATE';

  constructor(rate: number) {
    super(`commissionRate fuera de rango (0-100): ${rate}`);
  }
}

export class AppointmentNotFoundError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'APPOINTMENT_NOT_FOUND';

  constructor(appointmentId: string) {
    super(`Cita no encontrada: ${appointmentId}`);
  }
}

export class AppointmentForbiddenError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'APPOINTMENT_FORBIDDEN';

  constructor(reason = 'No tienes permiso para operar sobre esta cita') {
    super(reason);
  }
}

export class ClientNotFoundError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'CLIENT_NOT_FOUND';

  constructor(clientId: string) {
    super(`Cliente no encontrado o inactivo: ${clientId}`);
  }
}

export class BarberNotAvailableError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'BARBER_NOT_AVAILABLE';

  constructor(barberProfileId: string) {
    super(`Barbero inexistente o inactivo: ${barberProfileId}`);
  }
}

export class ServiceNotAvailableError extends AppointmentDomainError {
  readonly code: AppointmentErrorCode = 'SERVICE_NOT_AVAILABLE';

  constructor(serviceId: string) {
    super(`Servicio inexistente o inactivo: ${serviceId}`);
  }
}