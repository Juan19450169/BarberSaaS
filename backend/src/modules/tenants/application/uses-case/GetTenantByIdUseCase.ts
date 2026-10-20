import { type ITenantRepository } from "../../domain/ITenantRepository";
import { Tenant, TenantNotFoundError } from "../../domain/Tenant";

export class GetTenantByIdUseCase {
    constructor(private readonly tenantRepository: ITenantRepository){}

    async execute(tenantId: string): Promise<Tenant> {
        const tenant = await this.tenantRepository.findById(tenantId);
        if(!tenant){
            throw new TenantNotFoundError(tenantId);
        }
        return tenant;
    }
}