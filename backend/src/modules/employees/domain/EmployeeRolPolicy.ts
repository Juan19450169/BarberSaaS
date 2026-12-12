export const STAFF_ROLES = ['OWNER', 'ADMIN', 'RECEPTIONIST', 'BARBER'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const isStaffRole = (value: string): value is StaffRole =>
    (STAFF_ROLES as readonly string[]).includes(value);

export const MANAGER_ROLES: readonly StaffRole[] = ['OWNER', 'ADMIN'];

const CREATION_MATRIX: Readonly<Record<StaffRole, readonly StaffRole[]>> = {
    OWNER: ['ADMIN', 'RECEPTIONIST', 'BARBER'],
    ADMIN: ['RECEPTIONIST', 'BARBER'],
    RECEPTIONIST: [],
    BARBER: [],
};

export const canCreateRole = (actorRole: StaffRole, targetRole: StaffRole): boolean =>
    CREATION_MATRIX[actorRole].includes(targetRole);

export const canReadAnyEmployee = (actorRole: string): boolean =>
    isStaffRole(actorRole) && MANAGER_ROLES.includes(actorRole);

export const canManageStatus = (actorRole: StaffRole, targetRole: StaffRole): boolean =>
    canCreateRole(actorRole, targetRole);
