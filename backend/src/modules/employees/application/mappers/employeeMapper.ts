import type { EmployeeBarberProfileView, EmployeeUserData } from "../../domain/EmployeeView";
import { isStaffRole } from "../../domain/EmployeeRolPolicy";
import type { EmployeeUserRecord } from "../ports/IAuthPort";
import type { EmployeeBarberRecord } from "../ports/IBarberPort";

export const toStaffUserData = (record: EmployeeUserRecord): EmployeeUserData | null => {
    if (!isStaffRole(record.role)) {
    return null;
    }
    return {
    id: record.id,
    tenantId: record.tenantId,
    email: record.email,
    fullName: record.fullName,
    role: record.role,
    status: record.status,
    };
};

export const toBarberProfileView = (record: EmployeeBarberRecord): EmployeeBarberProfileView => ({
    id: record.id,
    bio: record.bio,
    specialties: record.specialties,
    commissionRate: record.commissionRate,
    isActive: record.isActive,
});