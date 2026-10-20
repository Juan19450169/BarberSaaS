import { type IServiceRepository, type UpdateServiceData } from '../../domain/IServiceRepository';
import { Service } from "../../domain/Service";
import { ServiceNotFoundError, ServiceValidationError } from "../../domain/errors";

export interface UpdateServiceInput {
    id:             string;
    tenantId:       string;
    name?:          string;
    description?:   string | null;
    durationMin?:   number;
    price?:         number;
    isActive?:      boolean;
}

export class UpdateServiceUseCase{
    constructor(private readonly serviceRepository: IServiceRepository){}

    async execute(input: UpdateServiceInput): Promise<Service> {
        if(!input.tenantId) throw new ServiceValidationError('tenant is required');
        if (!input.id) throw new ServiceValidationError('id is required');

        const data: UpdateServiceData = {};

        if (input.name !== undefined) {
        const name = input.name.trim();
        if (!name) throw new ServiceValidationError('name cannot be empty');
        data.name = name;
    }
    if (input.description !== undefined) {
        data.description = input.description?.trim() || null;
    }
    if (input.durationMin !== undefined) {
        if (!Number.isInteger(input.durationMin) || input.durationMin <= 0) {
        throw new ServiceValidationError('durationMin must be an integer greater than 0');
    }
        data.durationMin = input.durationMin;
    }
    if (input.price !== undefined) {
        if (typeof input.price !== 'number' || !Number.isFinite(input.price) || input.price < 0) {
        throw new ServiceValidationError('price must be a number greater than or equal to 0');
    }
        data.price = input.price;
    }
    if (input.isActive !== undefined) {
        data.isActive = input.isActive;
    }

    if (Object.keys(data).length === 0) {
        throw new ServiceValidationError('at least one field must be provided');
    }

    const updated = await this.serviceRepository.update(input.id, input.tenantId, data);
    if (!updated) throw new ServiceNotFoundError(input.id);
    return updated;
    }
}