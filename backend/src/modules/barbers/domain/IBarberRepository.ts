import type { BarberProfile } from "./BarberProfile";
import type { Schedule } from "./Schedule";
import type { TransactionContext } from '../../../shared/database/TransactionContext';

export interface CreateBarberDTO {
    readonly profile: BarberProfile;
}

export interface BarberWithDetails {
    readonly profile: BarberProfile;
    readonly schedule: readonly Schedule[];
    readonly fullName?: string;
}

export interface IBarberRepository {
    createBarber(dto: CreateBarberDTO, ctx?: TransactionContext): Promise<BarberProfile>;
    
    setSchedules(
        tenantId: string,
        barberProfileId: string,
        schedules: readonly Schedule[],
        ctx?: TransactionContext
    ): Promise<readonly Schedule[]>;
    
    listByTenant(tenantId: string, ctx?: TransactionContext): Promise<readonly BarberWithDetails[]>;

    findById(
        tenantId: string,
        barberProfileId: string,
        ctx?: TransactionContext
    ): Promise<BarberWithDetails | null>;

    findByUserId(
        userId: string,
        tenantId: string,
        ctx?: TransactionContext
    ): Promise<BarberProfile | null>;

    listByUserIds(
        userIds: readonly string[],
        tenantId: string,
        ctx?: TransactionContext
    ): Promise<BarberProfile[]>;

    setActiveByUserId(
        userId: string,
        tenantId: string,
        isActive: boolean,
        ctx?: TransactionContext
    ): Promise<BarberProfile | null>;
}