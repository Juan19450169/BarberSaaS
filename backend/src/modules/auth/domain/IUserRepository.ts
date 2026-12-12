import type { User } from './User.ts'
import type { TransactionContext } from '../../../shared/database/TransactionContext';

export interface IUserRepository {
    findByEmail(email: string, tenantId: string, ctx?: TransactionContext): Promise<User | null>;

    findById(id: string, ctx?: TransactionContext): Promise<User | null>;

    findByIdAndTenant(
        id: string,
        tenant: string,
        ctx?: TransactionContext,
    ): Promise<User | null>;

    findAllByTenant(tenantId: string, ctx?: TransactionContext): Promise<User[]>;

    /** Crea ó actualiza. El tenant del usuario es inmutable una vez persisitido */
    save(user: User, ctx?: TransactionContext): Promise<void>;

}