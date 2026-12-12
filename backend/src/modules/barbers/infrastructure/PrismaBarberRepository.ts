import { 
    Prisma,
    type BarberProfile as BarberProfileModel,
    type Schedule as ScheduleModel,
    type PrismaClient } from "@prisma/client";
import { BarberProfileAlreadyExistsError, BarberNotFoundError, BarberValidationError } from "../domain/BarberErrors";
import { BarberProfile } from "../domain/BarberProfile";
import type {
    BarberWithDetails,
    CreateBarberDTO,
    IBarberRepository,
} from "../domain/IBarberRepository";
import { Schedule } from "../domain/Schedule";
import type { TransactionContext } from '../../../shared/database/TransactionContext';


const detailsInclude = {
    schedules: { orderBy: { dayOfWeek: 'asc' } },
    user: { select: { fullName: true } },
} satisfies Prisma.BarberProfileInclude;

type BarberDetailsRow = Prisma.BarberProfileGetPayload<{ include: typeof detailsInclude }>;

export class PrismaBarberRepository implements IBarberRepository {
    public constructor(private readonly prisma: PrismaClient) {}

    public async createBarber(dto: CreateBarberDTO, ctx?: TransactionContext): Promise<BarberProfile> {
    const { profile } = dto;
    const client = this.client(ctx);

    try {
        const row = await client.barberProfile.create({
        data: {
            id: profile.id,
            tenantId: profile.tenantId,
            userId: profile.userId,
            bio: profile.bio,
            specialties: [...profile.specialties],
            commissionRate: new Prisma.Decimal(profile.commissionRate),
            isActive: profile.isActive,
        },
        });
        return this.toProfile(row);
    } catch (error: unknown) {
        if (this.isKnownError(error, "P2002")) {
        throw new BarberProfileAlreadyExistsError(profile.userId);
        }
        if (this.isKnownError(error, "P2003")) {
        throw new BarberValidationError("userId no corresponde a un usuario existente");
        }
        throw error;
    }
}

    public async setSchedules(
    tenantId: string,
    barberProfileId: string,
    schedules: readonly Schedule[],
    ctx?: TransactionContext,
    ): Promise<readonly Schedule[]> {
    return this.runInTransaction(ctx, async (tx) => {
        const barber = await tx.barberProfile.findFirst({
        where: { id: barberProfileId, tenantId },
        select: { id: true },
        });
        if (barber === null) {
        throw new BarberNotFoundError(barberProfileId);
        }

        await tx.schedule.deleteMany({ where: { barberProfileId } });
        await tx.schedule.createMany({
        data: schedules.map((schedule) => ({
            id: schedule.id,
            barberProfileId,
            dayOfWeek: schedule.dayOfWeek,
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            isWorking: schedule.isWorking,
        })),
        });

        const rows = await tx.schedule.findMany({
        where: { barberProfileId },
        orderBy: { dayOfWeek: "asc" },
        });
        return rows.map((row) => this.toSchedule(row));
    });
}

    public async listByTenant(
    tenantId: string,
    ctx?: TransactionContext,
    ): Promise<readonly BarberWithDetails[]> {
    const rows = await this.client(ctx).barberProfile.findMany({
        where: { tenantId },
        include: detailsInclude,
        orderBy: { createdAt: "asc" },
    });
    return rows.map((row) => this.toDetails(row));
    }

    public async findById(
    tenantId: string,
    barberProfileId: string,
    ctx?: TransactionContext,
    ): Promise<BarberWithDetails | null> {
    const row = await this.client(ctx).barberProfile.findFirst({
        where: { id: barberProfileId, tenantId },
        include: detailsInclude,
    });
    return row === null ? null : this.toDetails(row);
    }

    public async findByUserId(
    userId: string,
    tenantId: string,
    ctx?: TransactionContext,
    ): Promise<BarberProfile | null> {
    const row = await this.client(ctx).barberProfile.findFirst({
        where: { userId, tenantId },
    });
    return row === null ? null : this.toProfile(row);
    }

    public async listByUserIds(
    userIds: readonly string[],
    tenantId: string,
    ctx?: TransactionContext,
    ): Promise<BarberProfile[]> {
    if (userIds.length === 0) {
        return [];
    }
    const rows = await this.client(ctx).barberProfile.findMany({
        where: { tenantId, userId: { in: [...userIds] } },
        orderBy: { createdAt: "asc" },
    });
    return rows.map((row) => this.toProfile(row));
    }

    private client(ctx: TransactionContext | undefined): TransactionContext {
    return ctx ?? this.prisma;
    }

    public async setActiveByUserId(
        userId: string, 
        tenantId: string, 
        isActive: boolean, 
        ctx?: TransactionContext): Promise<BarberProfile | null> {
        const db = ctx ?? this.prisma;
        const { count } = await db.barberProfile.updateMany({
            where: { userId, tenantId },
            data: { isActive }
        });
        if(count === 0){
            return null;
        }
        return this.findByUserId(userId, tenantId, ctx)
    }

    private async runInTransaction<T>(
    ctx: TransactionContext | undefined,
    work: (tx: TransactionContext) => Promise<T>,
    ): Promise<T> {
    if (ctx !== undefined) {
        return work(ctx);
    }
    return this.prisma.$transaction((tx) => work(tx));
    }

    private toProfile(row: BarberProfileModel): BarberProfile {
    return new BarberProfile({
        id: row.id,
        tenantId: row.tenantId,
        userId: row.userId,
        bio: row.bio,
        specialties: row.specialties,
        commissionRate: row.commissionRate.toNumber(),
        isActive: row.isActive,
    });
    }

    private toDetails(row: BarberDetailsRow): BarberWithDetails & { fullName?: string } {
    return {
    profile: this.toProfile(row),
    schedule: row.schedules.map((schedule) => this.toSchedule(schedule)),
    ...(row.user.fullName !== null ? { fullName: row.user.fullName } : {}),
    };
}

    private toSchedule(row: ScheduleModel): Schedule {
    return new Schedule({
        id: row.id,
        barberProfileId: row.barberProfileId,
        dayOfWeek: row.dayOfWeek,
        startTime: row.startTime,
        endTime: row.endTime,
        isWorking: row.isWorking,
    });
    }

    private isKnownError(error: unknown, code: string): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
    }
}