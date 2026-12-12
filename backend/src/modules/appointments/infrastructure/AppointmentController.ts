import type { Request, Response } from 'express';
import type { CancelAppointmentUseCase } from '../application/uses-cases/CancelAppointmentUseCase';
import type { CompleteAppointmentUseCase } from '../application/uses-cases/CompleteAppointmentUseCase';
import type { CreateAppointmentUseCase } from '../application/uses-cases/CreateAppointmentUseCase';
import type { ListAppointmentsByTenantUseCase } from '../application/uses-cases/ListAppointmentsByTenantUseCase';
import { AppointmentStatus, type Appointment } from '../domain/Appointment';
import {
  AppointmentDomainError,
  AppointmentForbiddenError,
  InvalidAppointmentRequestError,
  type AppointmentErrorCode,
} from '../domain/AppointmentErrors';

export interface AuthUser {
  readonly userId: string;
  readonly tenantId: string;
  readonly role: string;
}

export const CUSTOMER_ROLE = 'CUSTOMER';
const MAX_NOTES_LENGTH = 500;

const HTTP_STATUS_BY_ERROR_CODE: Readonly<Record<AppointmentErrorCode, number>> = {
  OVERBOOKING: 409,
  INVALID_STATUS_TRANSITION: 409,
  ADVANCE_BOOKING: 400,
  CANCELLATION_TIME: 400,
  INVALID_TIME_SLOT: 400,
  INVALID_REQUEST: 400,
  APPOINTMENT_FORBIDDEN: 403,
  APPOINTMENT_NOT_FOUND: 404,
  CLIENT_NOT_FOUND: 404,
  BARBER_NOT_AVAILABLE: 422,
  SERVICE_NOT_AVAILABLE: 422,
  INVALID_COMMISSION_RATE: 422,
};

/** Lee req.user (poblado por authMiddleware) validando su forma en runtime. */
export function getAuthUser(req: Request): AuthUser | null {
  const raw: unknown = (req as unknown as { user?: unknown }).user;
  if (typeof raw !== 'object' || raw === null) return null;

  const { userId, tenantId, role } = raw as Record<string, unknown>;
  if (typeof userId === 'string' && typeof tenantId === 'string' && typeof role === 'string') {
    return { userId, tenantId, role };
  }
  return null;
}

export class AppointmentController {
  constructor(
    private readonly createAppointment: CreateAppointmentUseCase,
    private readonly cancelAppointment: CancelAppointmentUseCase,
    private readonly completeAppointment: CompleteAppointmentUseCase,
    private readonly listAppointments: ListAppointmentsByTenantUseCase,
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = this.requireUser(req);
      const body = this.requireBody(req.body);

      const clientId =
        user.role === CUSTOMER_ROLE ? user.userId : this.requireString(body, 'clientId');

      const appointment = await this.createAppointment.execute({
        tenantId: user.tenantId,
        clientId,
        barberProfileId: this.requireString(body, 'barberProfileId'),
        serviceId: this.requireString(body, 'serviceId'),
        scheduledAt: this.requireDate(body, 'scheduledAt'),
        notes: this.optionalNotes(body),
      });

      res.status(201).json(this.toResponse(appointment));
    } catch (error) {
      this.handleError(res, error);
    }
  };

  list = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = this.requireUser(req);
      const query = req.query as Record<string, unknown>;

      const appointments = await this.listAppointments.execute({
        tenantId: user.tenantId,
        from: this.optionalQueryDate(query, 'from'),
        to: this.optionalQueryDate(query, 'to'),
        status: this.optionalQueryStatus(query),
        barberProfileId: this.optionalQueryString(query, 'barberProfileId'),
        // Un CUSTOMER solo ve sus propias citas.
        clientId:
          user.role === CUSTOMER_ROLE
            ? user.userId
            : this.optionalQueryString(query, 'clientId'),
        limit: this.optionalQueryInt(query, 'limit'),
        offset: this.optionalQueryInt(query, 'offset'),
      });

      res.status(200).json(appointments.map((a) => this.toResponse(a)));
    } catch (error) {
      this.handleError(res, error);
    }
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = this.requireUser(req);
      const appointment = await this.cancelAppointment.execute({
        tenantId: user.tenantId,
        appointmentId: this.requireParam(req, 'id'),
        actorClientId: user.role === CUSTOMER_ROLE ? user.userId : undefined,
      });

      res.status(200).json(this.toResponse(appointment));
    } catch (error) {
      this.handleError(res, error);
    }
  };

  complete = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = this.requireUser(req);
      const { appointment, commission } = await this.completeAppointment.execute({
        tenantId: user.tenantId,
        appointmentId: this.requireParam(req, 'id'),
      });

      res.status(200).json({ ...this.toResponse(appointment), commission });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  // ---------- helpers ----------

  private requireUser(req: Request): AuthUser {
    const user = getAuthUser(req);
    if (!user) throw new AppointmentForbiddenError('Usuario no autenticado');
    return user;
  }

  private requireBody(body: unknown): Record<string, unknown> {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new InvalidAppointmentRequestError('El cuerpo de la petición debe ser un objeto JSON');
    }
    return body as Record<string, unknown>;
  }

  private requireParam(req: Request, name: string): string {
    const value = req.params[name];
    if (typeof value !== 'string' || value.trim() === '') {
      throw new InvalidAppointmentRequestError(`Parámetro de ruta requerido: ${name}`);
    }
    return value;
  }

  private requireString(source: Record<string, unknown>, field: string): string {
    const value = source[field];
    if (typeof value !== 'string' || value.trim() === '') {
      throw new InvalidAppointmentRequestError(`"${field}" es requerido y debe ser texto`);
    }
    return value.trim();
  }

  private requireDate(source: Record<string, unknown>, field: string): Date {
    const date = this.parseDate(this.requireString(source, field), field);
    return date;
  }

  private optionalNotes(source: Record<string, unknown>): string | null {
    const value = source['notes'];
    if (value === undefined || value === null) return null;
    if (typeof value !== 'string' || value.length > MAX_NOTES_LENGTH) {
      throw new InvalidAppointmentRequestError(
        `"notes" debe ser texto de máximo ${MAX_NOTES_LENGTH} caracteres`,
      );
    }
    return value.trim() === '' ? null : value.trim();
  }

  private parseDate(raw: string, field: string): Date {
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
      throw new InvalidAppointmentRequestError(`"${field}" debe ser una fecha ISO 8601 válida`);
    }
    return date;
  }

  private optionalQueryString(query: Record<string, unknown>, field: string): string | undefined {
    const value = query[field];
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || value.trim() === '') {
      throw new InvalidAppointmentRequestError(`"${field}" debe ser texto`);
    }
    return value.trim();
  }

  private optionalQueryDate(query: Record<string, unknown>, field: string): Date | undefined {
    const raw = this.optionalQueryString(query, field);
    return raw === undefined ? undefined : this.parseDate(raw, field);
  }

  private optionalQueryInt(query: Record<string, unknown>, field: string): number | undefined {
    const raw = this.optionalQueryString(query, field);
    if (raw === undefined) return undefined;
    if (!/^\d+$/.test(raw)) {
      throw new InvalidAppointmentRequestError(`"${field}" debe ser un entero >= 0`);
    }
    return Number(raw);
  }

  private optionalQueryStatus(query: Record<string, unknown>): AppointmentStatus | undefined {
    const raw = this.optionalQueryString(query, 'status');
    if (raw === undefined) return undefined;

    const match = Object.values(AppointmentStatus).find((status) => status === raw);
    if (!match) {
      throw new InvalidAppointmentRequestError(
        `"status" debe ser uno de: ${Object.values(AppointmentStatus).join(', ')}`,
      );
    }
    return match;
  }

  private toResponse(appointment: Appointment) {
    return {
      id: appointment.id,
      tenantId: appointment.tenantId,
      clientId: appointment.clientId,
      barberProfileId: appointment.barberProfileId,
      serviceId: appointment.serviceId,
      scheduledAt: appointment.scheduledAt.toISOString(),
      endAt: appointment.endAt.toISOString(),
      status: appointment.status,
      totalPrice: appointment.totalPrice,
      notes: appointment.notes,
      createdAt: appointment.createdAt.toISOString(),
      updatedAt: appointment.updatedAt.toISOString(),
    };
  }

  private handleError(res: Response, error: unknown): void {
    if (error instanceof AppointmentDomainError) {
      res
        .status(HTTP_STATUS_BY_ERROR_CODE[error.code])
        .json({ error: { code: error.code, message: error.message } });
      return;
    }

    console.error('[appointments] Error no controlado', error);
    res
      .status(500)
      .json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
}