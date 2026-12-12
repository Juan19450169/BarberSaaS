import type { TransactionContext } from "../../../../shared/database/TransactionContext";
import type { User } from '../../domain/User';
import type { IUserRepository } from "../../domain/IUserRepository";
import { UserNotFoundError } from "../../domain/UserStatusErrors";

export type ManageableUserStatus = 'ACTIVE' | 'INACTIVE';

export interface UpdateUserStatusInput {
    readonly tenantId: string;
    readonly userId: string;
    readonly status: ManageableUserStatus;
}

export class UpdateUserStatusUseCase{
    constructor(private readonly userRepository: IUserRepository){}

    async execute(input: UpdateUserStatusInput, ctx?: TransactionContext): Promise<User> {
        const user = await this.userRepository.findByIdAndTenant(input.userId, input.tenantId, ctx);
        if(user === null){
            throw new UserNotFoundError(input.userId);
        }

        const update = user.withStatus(input.status);
        await this.userRepository.save(update, ctx);
        return update;
    }
}