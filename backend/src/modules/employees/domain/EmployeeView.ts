import type { StaffRole } from "./EmployeeRolPolicy";

export interface EmployeeBarberProfileView {
    readonly id: string;
    readonly bio: string | null;
    readonly specialties: readonly string[];
    readonly commissionRate: number;
    readonly isActive: boolean;
}

export interface EmployeeUserData {
    readonly id: string;
    readonly tenantId: string;
    readonly email: string;
    readonly fullName: string | null;
    readonly role: StaffRole;
    readonly status: string;
}

export interface EmployeeView {
    readonly id: string;
    readonly tenantId: string;
    readonly email: string;
    readonly fullName: string | null;
    readonly role: StaffRole;
    readonly status: string;
    readonly barberProfile: EmployeeBarberProfileView | null;
}

export const buildEmployeeView = (
    user: EmployeeUserData,
    barberProfile: EmployeeBarberProfileView | null,
): EmployeeView => ({
    id: user.id,
    tenantId: user.tenantId,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    status: user.status,
    barberProfile,
});