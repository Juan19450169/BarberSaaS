import type { TransactionContext } from "../../../../shared/database/TransactionContext";
import type { IUserRepository } from "../../domain/IUserRepository";
import { InvalidUserError, type User, type UserRole, type UserStatus } from "../../domain/User";


export interface UserSummary {
    readonly id: string;
    readonly tenantId: string;
    readonly email: string;
    readonly fullName: string | null;
    readonly role: UserRole;
    readonly status: UserStatus;
}

export function toUserSummary(user: User): UserSummary {
    return {
        id: user.id,
        tenantId: user.tenantId,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        status: user.status
    }
}

export class ListUserByTenantUseCase {
    constructor(private readonly userRepository: IUserRepository){}

    async execute(tenantId: string, ctx?: TransactionContext): Promise<UserSummary[]> {
        if(tenantId.trim() === ''){
            throw new InvalidUserError('Tenant ad is required');
        }

        const users = await this.userRepository.findAllByTenant(tenantId, ctx);

        return users.map(toUserSummary);
    }
}