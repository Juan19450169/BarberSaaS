import { type IServiceRepository } from "../../domain/IServiceRepository";
import { type Service } from "../../domain/Service";
import { ServiceValidationError } from "../../domain/errors";

export interface CreateServiceInput {
    tenantId:       string;
    name:           string;
    description?:   string | null;
    durationMin:    number;
    price:          number;
}

export class CreateServiceUseCase {
    constructor(private readonly serviceRepository: IServiceRepository){}

    async execute(input: CreateServiceInput): Promise<Service> {
        const name = input.name?.trim();

        if(!input.tenantId) throw new ServiceValidationError('tenantId is required');
        if(!name) throw new ServiceValidationError('name is required');
        if(!Number.isInteger(input.durationMin) || input.durationMin <= 0) {
            throw new ServiceValidationError('durationMin must be in integer greater than 0');
        }

        return this.serviceRepository.create({
            tenantId: input.tenantId,
            name,
            description: input.description?.trim() || null,
            durationMin: input.durationMin,
            price: input.price,
        });
    }
}