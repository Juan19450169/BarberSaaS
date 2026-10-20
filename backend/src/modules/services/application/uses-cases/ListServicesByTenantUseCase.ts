import { type IServiceRepository } from "../../domain/IServiceRepository";
import { Service } from "../../domain/Service";
import { ServiceValidationError } from "../../domain/errors";

export interface ListServicesByTenantInput {
    tenantId:       string;
    onlyActive?:    boolean;
}

export class ListServicesByTenantUseCase {
    constructor(private readonly serviceRepository: IServiceRepository){}

    async execute(input: ListServicesByTenantInput): Promise<Service[]>{
        if(!input.tenantId) throw new ServiceValidationError('tenant is required');
        return this.serviceRepository.listByTenant(input.tenantId, input.onlyActive ?? false);
    }
}