import type { UserStatus, UserSummary} from '../../auth';

export type ClientStatus = UserStatus;

export const CLIENT_STATUSES: readonly ClientStatus[] = [
    'ACTIVE',
    'INACTIVE',
    'SUSPENDED',
    'PENDING_VERIFICATION'
]

export interface ClientDto {
    id: string;
    tenantId: string;
    email: string;
    fullName: string | null;
    status: ClientStatus;
}

export function toClientDto(user: UserSummary): ClientDto {
    return {
        id: user.id,
        tenantId: user.tenantId,
        email: user.email,
        fullName: user.fullName,
        status: user.status
    }
}

export class ClientNotFoundError extends Error {
    constructor() {
        super('Cliente no encontrado');
        this.name = 'ClientNotFoundError'
    }
}

export class ClientValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'ClientValidationError';
    }
}