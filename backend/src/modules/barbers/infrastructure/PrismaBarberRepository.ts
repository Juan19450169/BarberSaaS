import { Prisma, Role, UserStatus, type PrismaClient } from "@prisma/client";
import { BarberEmailAlreadyExistsError, BarberNotFoundError } from "../domain/BarberErrors";
import { BarberProfile } from "../domain/BarberProfile";
import type {
    BarberWithDetails,
    CreateBarberDTO,
    IBarberRepository,
} from "../domain/IBarberRepository";
import { Schedule } from "../domain/Schedule";

const barberInclude = {
    user: { select: { email: true } },
    schedules: { orderBy: { dayOfWeek: "asc" } },
} satisfies Prisma.BarberProfileInclude;

type BarberRow = Prisma.BarberProfileGetPayload<{ include: typeof barberInclude }>;
type ScheduleRow = Prisma.ScheduleGetPayload<Record<string, never>>;

export class PrismaBarberRepository implements IBarberRepository {
    public constructor(private readonly prisma: PrismaClient) {}

    public async createBarber(dto: CreateBarberDTO): Promise<BarberWithDetails> {
    const { profile } = dto;

    try {
        const row = await this.prisma.$transaction(async (tx) => {
        await tx.user.create({
            data: {
            id: profile.userId,
            tenantId: profile.tenantId,
            email: dto.email,
            passwordHash: dto.passwordHash,
            role: Role.BARBER,
            status: UserStatus.ACTIVE,
            },
        });

        return tx.barberProfile.create({
            data: {
            id: profile.id,
            tenantId: profile.tenantId,
            userId: profile.userId,
            bio: profile.bio,
            specialties: [...profile.specialties],
            commissionRate: new Prisma.Decimal(profile.commissionRate),
            isActive: profile.isActive,
            },
            include: barberInclude,
        });
        });

        return this.toDetails(row);
    } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new BarberEmailAlreadyExistsError(dto.email);
        }
        throw error;
    }
    }

    public async setSchedules(
    tenantId: string,
    barberProfileId: string,
    schedules: readonly Schedule[],
    ): Promise<readonly Schedule[]> {
    const rows = await this.prisma.$transaction(async (tx) => {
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

        return tx.schedule.findMany({
        where: { barberProfileId },
        orderBy: { dayOfWeek: "asc" },
        });
    });

    return rows.map((row) => this.toSchedule(row));
    }

    public async listByTenant(tenantId: string): Promise<readonly BarberWithDetails[]> {
    const rows = await this.prisma.barberProfile.findMany({
        where: { tenantId },
        include: barberInclude,
        orderBy: { createdAt: "asc" },
    });
    return rows.map((row) => this.toDetails(row));
    }

    public async findById(
    tenantId: string,
    barberProfileId: string,
    ): Promise<BarberWithDetails | null> {
    const row = await this.prisma.barberProfile.findFirst({
        where: { id: barberProfileId, tenantId },
        include: barberInclude,
    });
    return row === null ? null : this.toDetails(row);
    }

    private toDetails(row: BarberRow): BarberWithDetails {
    return {
        profile: new BarberProfile({
        id: row.id,
        tenantId: row.tenantId,
        userId: row.userId,
        bio: row.bio,
        specialties: row.specialties,
        commissionRate: row.commissionRate.toNumber(),
        isActive: row.isActive,
        }),
        email: row.user.email,
        schedule: row.schedules.map((schedule: ScheduleRow) => this.toSchedule(schedule)),
    };
    }

    private toSchedule(row: ScheduleRow): Schedule {
    return new Schedule({
        id: row.id,
        barberProfileId: row.barberProfileId,
        dayOfWeek: row.dayOfWeek,
        startTime: row.startTime,
        endTime: row.endTime,
        isWorking: row.isWorking,
    });
    }
}