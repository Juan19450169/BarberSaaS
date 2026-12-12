import type { Appointment, AppointmentStatus } from '../../domain/Appointment';
import { AppointmentStatus as AppointmentStatusValues } from '../../domain/Appointment';
import { InvalidAppointmentRequestError } from '../../domain/AppointmentErrors';
import type { IAppointmentRepository } from '../../domain/IAppointmentRepository';

export interface ListAppointmentsByTenantInput {
    readonly tenantId: string;
    readonly from?: Date | undefined;
    readonly to?: Date | undefined;
    readonly status?: AppointmentStatus | undefined;
    readonly barberProfileId?: string | undefined;
    readonly clientId?: string | undefined;
    readonly limit?: number | undefined;
    readonly offset?: number | undefined;
}

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

export class ListAppointmentsByTenantUseCase {
    constructor(private readonly appointments: IAppointmentRepository) {}

    async execute(input: ListAppointmentsByTenantInput): Promise<readonly Appointment[]> {
    const { from, to, status, limit, offset } = input;

    if (from && to && from.getTime() > to.getTime()) {
        throw new InvalidAppointmentRequestError('"from" no puede ser posterior a "to"');
    }
    if (status !== undefined && !Object.values(AppointmentStatusValues).includes(status)) {
        throw new InvalidAppointmentRequestError(`Estado inválido: ${String(status)}`);
    }
    if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT)) {
        throw new InvalidAppointmentRequestError(`limit debe ser un entero entre 1 y ${MAX_LIMIT}`);
    }
    if (offset !== undefined && (!Number.isInteger(offset) || offset < 0)) {
        throw new InvalidAppointmentRequestError('offset debe ser un entero >= 0');
    }

    return this.appointments.findByTenant(input.tenantId, {
        from,
        to,
        status,
        barberProfileId: input.barberProfileId,
        clientId: input.clientId,
        limit: limit ?? DEFAULT_LIMIT,
        offset: offset ?? 0,
    });
    }
}