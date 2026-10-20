import { BarberValidationError } from "../../domain/BarberErrors";
import type { BarberWithDetails, IBarberRepository } from "../../domain/IBarberRepository";

export interface ListBarbersByTenantInput {
    readonly tenantId: string;
}

export class ListBarbersByTenantUseCase {
    public constructor(private readonly barberRepository: IBarberRepository) {}

    public async execute(input: ListBarbersByTenantInput): Promise<readonly BarberWithDetails[]> {
    const tenantId = input.tenantId.trim();
    if (tenantId === "") {
        throw new BarberValidationError("tenantId es requerido");
    }
    return this.barberRepository.listByTenant(tenantId);
    }
}