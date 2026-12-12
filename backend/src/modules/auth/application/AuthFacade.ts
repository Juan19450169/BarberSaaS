import type { TransactionContext } from "../../../shared/database/TransactionContext";
import type { IUserRepository } from "../domain/IUserRepository";
import type { UserRole } from "../domain/User";
import { 
    ListUserByTenantUseCase, 
    toUserSummary,
    type UserSummary
} from './uses-case/ListUsersByTenantUseCase';
import type {
    RegisterUserOutput,
    RegisterUserUseCase
} from './uses-case/RegisterUserUseCase';
import { 
    UpdateUserStatusUseCase, 
    type ManageableUserStatus
} from './uses-case/UpdateUserStatusUseCase';

export interface CreateAuthUserInput {
    readonly tenantId: string;
    readonly email: string;
    readonly password: string;
    readonly fullName: string;
    readonly role: UserRole;
}

export type CreateAuthUserOutput = RegisterUserOutput;

export class AuthFacade {
    private readonly updateUserStatusUseCase: UpdateUserStatusUseCase;

    constructor(
        private readonly registerUser: RegisterUserUseCase,
        private readonly listUser: ListUserByTenantUseCase,
        private readonly userRepository: IUserRepository,
        updateUserStatusUseCase?:UpdateUserStatusUseCase
    ){
        this.updateUserStatusUseCase =
        updateUserStatusUseCase ?? new UpdateUserStatusUseCase(this.userRepository);
    }

    createUser(
        input: CreateAuthUserInput, 
        ctx?: TransactionContext
    ): Promise<CreateAuthUserOutput> {
        return this.registerUser.execute(input, ctx);
    }

    ListUserByTenant(
        tenantId: string,
        ctx?: TransactionContext
    ): Promise<UserSummary[]>{
        return this.listUser.execute(tenantId, ctx);
    }

    async findUserById(
        tenantId: string,
        userId: string,
        ctx?: TransactionContext
    ): Promise<UserSummary | null>{
        const user = await this.userRepository.findByIdAndTenant(userId, tenantId, ctx);

        return user !== null ? toUserSummary(user) : null; 
    }

    async updateUserStatus(
        tenantId: string,
        userId: string,
        status: ManageableUserStatus,
        ctx?: TransactionContext
    ): Promise<UserSummary> {
        const user = await this.updateUserStatusUseCase.execute({ tenantId, userId, status}, ctx);
        return toUserSummary(user);
    }
}