import type { StaffRole } from '../../domain/EmployeeRolPolicy';
import type { TransactionContext } from '../../../../shared/database/TransactionContext';
import type { ManageableStatus } from '../../domain/EmployeeStatus';

export interface EmployeeUserRecord {
    readonly id: string;
    readonly tenantId: string;
    readonly email: string;
    readonly fullName: string | null;
    readonly role: string;
    readonly status: string;
}

export interface CreateEmployeeUserInput {
    readonly tenantId: string;
    readonly email: string;
    readonly password: string;
    readonly fullName: string;
    readonly role: StaffRole;
}

export interface UpdateEmployeeUserStatusInput {
    readonly tenantId: string;
    readonly userId: string;
    readonly status: ManageableStatus;
} 

export interface IAuthPort {
    createUser(input: CreateEmployeeUserInput, ctx?: TransactionContext): Promise<EmployeeUserRecord>;
    listUsersByTenant(tenantId: string, ctx?: TransactionContext): Promise<EmployeeUserRecord[]>;
    updateUserStatus(input: UpdateEmployeeUserStatusInput, ctx?: TransactionContext): Promise<EmployeeUserRecord>;
    findUserById(id: string, tenantId: string, ctx?: TransactionContext): Promise<EmployeeUserRecord | null>;
}