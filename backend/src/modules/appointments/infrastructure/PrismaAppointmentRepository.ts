import { Prisma, type Appointment as AppointmentRow, type PrismaClient } from '@prisma/client';
import { Appointment, AppointmentStatus } from '../domain/Appointment';
import { AppointmentNotFoundError, OverbookingException } from '../domain/AppointmentErrors';
import type {
  AppointmentFilters,
  IAppointmentRepository,
} from '../domain/IAppointmentRepository';
import { TimeSlot } from '../domain/TimeSlot';

export class PrismaAppointmentRepository implements IAppointmentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(appointment: Appointment): Promise<Appointment> {
    const row = await this.prisma.$transaction(async (tx) => {
      // Serializa las reservas concurrentes del mismo barbero (lock liberado al cerrar la transacción).
      const lockKey = `${appointment.tenantId}:${appointment.barberProfileId}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const conflict = await tx.appointment.findFirst({
        where: this.overlapWhere(
          appointment.tenantId,
          appointment.barberProfileId,
          appointment.timeSlot,
        ),
        select: { id: true },
      });
      if (conflict) {
        throw new OverbookingException(appointment.barberProfileId, appointment.timeSlot);
      }

      return tx.appointment.create({
        data: {
          id: appointment.id,
          tenantId: appointment.tenantId,
          clientId: appointment.clientId,
          barberProfileId: appointment.barberProfileId,
          serviceId: appointment.serviceId,
          scheduledAt: appointment.timeSlot.startAt,
          endAt: appointment.timeSlot.endAt,
          status: appointment.status,
          totalPrice: new Prisma.Decimal(appointment.totalPrice),
          notes: appointment.notes,
        },
      });
    });

    return this.toDomain(row);
  }

  async findOverlapping(
    tenantId: string,
    barberProfileId: string,
    slot: TimeSlot,
    excludeAppointmentId?: string,
  ): Promise<readonly Appointment[]> {
    const rows = await this.prisma.appointment.findMany({
      where: this.overlapWhere(tenantId, barberProfileId, slot, excludeAppointmentId),
      orderBy: { scheduledAt: 'asc' },
    });
    return rows.map((row) => this.toDomain(row));
  }

  async findById(id: string, tenantId: string): Promise<Appointment | null> {
    const row = await this.prisma.appointment.findFirst({ where: { id, tenantId } });
    return row ? this.toDomain(row) : null;
  }

  async findByTenant(
    tenantId: string,
    filters: AppointmentFilters,
  ): Promise<readonly Appointment[]> {
    const where: Prisma.AppointmentWhereInput = { tenantId };

    if (filters.status) where.status = filters.status;
    if (filters.barberProfileId) where.barberProfileId = filters.barberProfileId;
    if (filters.clientId) where.clientId = filters.clientId;

    if (filters.from || filters.to) {
      const scheduledAt: Prisma.DateTimeFilter = {};
      if (filters.from) scheduledAt.gte = filters.from;
      if (filters.to) scheduledAt.lte = filters.to;
      where.scheduledAt = scheduledAt;
    }

    const rows = await this.prisma.appointment.findMany({
      where,
      orderBy: { scheduledAt: 'asc' },
      take: filters.limit ?? 100,
      skip: filters.offset ?? 0,
    });
    return rows.map((row) => this.toDomain(row));
  }

  async updateStatus(
    id: string,
    tenantId: string,
    status: AppointmentStatus,
  ): Promise<Appointment> {
    const row = await this.prisma.$transaction(async (tx) => {
      // updateMany permite filtrar por tenantId (update exige un único campo único).
      const { count } = await tx.appointment.updateMany({
        where: { id, tenantId },
        data: { status },
      });
      if (count === 0) throw new AppointmentNotFoundError(id);

      return tx.appointment.findFirst({ where: { id, tenantId } });
    });

    if (!row) throw new AppointmentNotFoundError(id);
    return this.toDomain(row);
  }

  private overlapWhere(
    tenantId: string,
    barberProfileId: string,
    slot: TimeSlot,
    excludeAppointmentId?: string,
  ): Prisma.AppointmentWhereInput {
    const where: Prisma.AppointmentWhereInput = {
      tenantId,
      barberProfileId,
      status: { not: AppointmentStatus.CANCELLED },
      scheduledAt: { lt: slot.endAt },
      endAt: { gt: slot.startAt },
    };
    if (excludeAppointmentId) where.id = { not: excludeAppointmentId };
    return where;
  }

  private toDomain(row: AppointmentRow): Appointment {
    return new Appointment({
      id: row.id,
      tenantId: row.tenantId,
      clientId: row.clientId,
      barberProfileId: row.barberProfileId,
      serviceId: row.serviceId,
      timeSlot: new TimeSlot(row.scheduledAt, row.endAt),
      totalPrice: row.totalPrice.toNumber(),
      status: row.status,
      notes: row.notes,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}