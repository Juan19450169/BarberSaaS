export const MANAGEABLE_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type ManageableStatus = (typeof MANAGEABLE_STATUSES)[number];

export const isManageableStatus = (value: unknown): value is ManageableStatus =>
    typeof value === 'string' && (MANAGEABLE_STATUSES as readonly string[]).includes(value);
