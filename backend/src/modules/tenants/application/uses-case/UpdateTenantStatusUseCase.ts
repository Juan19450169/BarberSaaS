import type { ITenantRepository } from "../../domain/ITenantRepository";
import { Tenant, TenantNotFoundError, type TenantStatus } from "../../domain/Tenant";

export interface UpdateTenantStatusInput {
    readonly tenantId: string;
    readonly status: TenantStatus;
}

export class UpdateTenantStatusUseCase {
    constructor(private readonly tenantRepository: ITenantRepository){}

    async execute(input: UpdateTenantStatusInput): Promise<Tenant> {
        const tenant = await this.tenantRepository.findById(input.tenantId);
        if(!tenant) {
            throw new TenantNotFoundError(input.tenantId);
        }

        if(tenant.status === input.status) {
            return tenant;
        }

        return this.tenantRepository.updateStatus(input.tenantId, input.status);
    }
}