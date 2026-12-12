// Supuesto: AuthFacade expone createUser, listUsersByTenant y findUserById (todos con ctx?: TransactionContext).
import type { AuthFacade } from '../../../auth';
import type { TransactionContext } from '../../../../shared/database/TransactionContext';
import type {
    CreateEmployeeUserInput,
    EmployeeUserRecord,
    IAuthPort,
    UpdateEmployeeUserStatusInput,
} from '../../application/ports/IAuthPort';

interface FacadeUserShape {
    readonly id: string;
    readonly tenantId: string;
    readonly email: string;
    readonly fullName?: string | null;
    readonly role: string;
    readonly status: string;
}

const toRecord = (user: FacadeUserShape): EmployeeUserRecord => ({
    id: user.id,
    tenantId: user.tenantId,
    email: user.email,
    fullName: user.fullName ?? null,
    role: user.role,
    status: user.status,
});

export class AuthFacadeAdapter implements IAuthPort {
    constructor(private readonly facade: AuthFacade) {}

    async createUser(input: CreateEmployeeUserInput, ctx?: TransactionContext): Promise<EmployeeUserRecord> {
    const created = await this.facade.createUser(input, ctx);
    return toRecord({
        id: created.userId,
        tenantId: created.tenantId,
        email: created.email,
        fullName: created.fullName,
        role: created.role,
        status: 'ACTIVE',
    });
    }

    async listUsersByTenant(tenantId: string, 
        ctx?: TransactionContext
    ): Promise<EmployeeUserRecord[]> {
    const users = await this.facade.ListUserByTenant(tenantId, ctx);
    return users.map(toRecord);
    }

    async findUserById(id: string, tenantId: string, 
        ctx?: TransactionContext
    ): Promise<EmployeeUserRecord | null> {
    // ⚠️ En AuthFacade el primer parámetro es tenantId y el segundo es userId (id)
    const user = await this.facade.findUserById(tenantId, id, ctx);
    return user === null ? null : toRecord(user);
    } 

    async updateUserStatus(input: UpdateEmployeeUserStatusInput, 
        ctx?: TransactionContext
    ): Promise<EmployeeUserRecord> {
        return toRecord(await this.facade.updateUserStatus(input.tenantId, input.userId, input.status, ctx));
    }
}