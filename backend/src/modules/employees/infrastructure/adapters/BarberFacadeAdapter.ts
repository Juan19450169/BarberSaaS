// Supuesto: BarberFacade expone createBarberProfile, findByUserId y listByUserIds (todos con ctx?: TransactionContext).
import type { BarberFacade, BarberProfileDTO } from '../../../barbers';
import type { TransactionContext } from '../../../../shared/database/TransactionContext';
import type {
    CreateEmployeeBarberProfileInput,
    EmployeeBarberRecord,
    IBarberPort,
    SetEmployeeBarberActiveInput,
} from '../../application/ports/IBarberPort';

interface FacadeBarberShape {
    readonly id: string;
    readonly userId: string;
    readonly bio?: string | null;
    readonly specialties: readonly string[];
    readonly commissionRate: number;
    readonly isActive: boolean;
}

const toRecord = (barber: FacadeBarberShape): EmployeeBarberRecord => ({
    id: barber.id,
    userId: barber.userId,
    bio: barber.bio ?? null,
    specialties: barber.specialties,
    commissionRate: barber.commissionRate,
    isActive: barber.isActive,
});

export class BarberFacadeAdapter implements IBarberPort {
    constructor(private readonly facade: BarberFacade) {}

    async createProfile(
    input: CreateEmployeeBarberProfileInput,
    ctx?: TransactionContext,
    ): Promise<EmployeeBarberRecord> {
    const created = await this.facade.createBarberProfile(
        {
        tenantId: input.tenantId,
        userId: input.userId,
        bio: input.bio,
        specialties: [...input.specialties],
        commissionRate: input.commissionRate,
        },
        ctx,
    );
    return toRecord(created);
    }

    async findByUserId(userId: string, tenantId: string, ctx?: TransactionContext): Promise<EmployeeBarberRecord | null> {
    const barber = await this.facade.findByUserId(userId, tenantId, ctx);
    return barber === null ? null : toRecord(barber);
    }

    async listByUserIds(
    userIds: readonly string[],
    tenantId: string,
    ctx?: TransactionContext,
    ): Promise<EmployeeBarberRecord[]> {
    const barbers = await this.facade.listByUserIds(
        [...userIds], 
        tenantId, 
        ctx);
    return barbers.map(toRecord);
    }

    async setActiveByUserId(
        input: SetEmployeeBarberActiveInput, 
        ctx?: TransactionContext): 
        Promise<EmployeeBarberRecord | null> {
        const profile = await this.facade.setActiveByUserId(
            input.userId,
            input.tenantId,
            input.isActive,
            ctx
        );
        return profile === null ? null : toRecord(profile);
    }
}