import type { TransactionContext } from '../../../../shared/database/TransactionContext';


export interface EmployeeBarberRecord {
    readonly id: string;
    readonly userId: string;
    readonly bio: string | null;
    readonly specialties: readonly string[];
    readonly commissionRate: number;
    readonly isActive: boolean;
}

export interface CreateEmployeeBarberProfileInput {
    readonly tenantId: string;
    readonly userId: string;
    readonly bio: string | null;
    readonly specialties: readonly string[];
    readonly commissionRate: number;
}

export interface SetEmployeeBarberActiveInput {
    readonly tenantId: string;
    readonly userId: string;
    readonly isActive: boolean;
}

export interface IBarberPort {
    createProfile(input: CreateEmployeeBarberProfileInput, ctx?: TransactionContext): Promise<EmployeeBarberRecord>;
    findByUserId(userId: string, tenantId: string, ctx?: TransactionContext): Promise<EmployeeBarberRecord | null>;
    listByUserIds(userIds: readonly string[], tenantId: string, ctx?: TransactionContext): Promise<EmployeeBarberRecord[]>;
    setActiveByUserId(input: SetEmployeeBarberActiveInput, ctx?: TransactionContext): Promise<EmployeeBarberRecord | null>;
}