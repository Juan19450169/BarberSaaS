import { BarberValidationError } from "../../domain/BarberErrors";
import type { BarberWithDetails, IBarberRepository } from "../../domain/IBarberRepository";
import type { TransactionContext } from '../../../../shared/database/TransactionContext';

export interface ListBarbersByTenantInput {
    readonly tenantId: string;
}

export class ListBarbersByTenantUseCase {
    public constructor(private readonly barberRepository: IBarberRepository) {}

    public async execute(
        input: ListBarbersByTenantInput,
        ctx?: TransactionContext
    ): Promise<readonly BarberWithDetails[]> {
    const tenantId = input.tenantId.trim();
    if (tenantId === "") {
        throw new BarberValidationError("tenantId es requerido");
    }
    return this.barberRepository.listByTenant(tenantId, ctx);
    }
}