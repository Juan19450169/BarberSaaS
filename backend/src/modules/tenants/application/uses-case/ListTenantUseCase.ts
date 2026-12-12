import type { ITenantRepository } from "../../domain/ITenantRepository";
import { InvalidTenantError, Tenant } from "../../domain/Tenant";

export interface ListTenantsInput {
    readonly page?: number | undefined;
    readonly limit?: number | undefined;
}

export interface ListTenantsOutput {
    readonly items: Tenant[];
    readonly total: number; 
    readonly page: number;
    readonly limit: number;
    readonly totalPages: number;
}

export class ListTenantsUseCase {
    private static readonly DEFAULT_PAGE = 1;
    private static readonly DEFAULT_LIMIT = 20;
    private static readonly MAX_LIMIT = 100;

    constructor (private readonly tenantRepository: ITenantRepository){}

    async execute(input: ListTenantsInput ={}): Promise<ListTenantsOutput> {
        const page = input.page ?? ListTenantsUseCase.DEFAULT_PAGE;
        const limit = input.limit ?? ListTenantsUseCase.DEFAULT_LIMIT;

        if(!Number.isInteger(page) || page < 1) {
            throw new InvalidTenantError('page must be a integer >=1');
        }

        if(!Number.isInteger(limit) || limit < 1 || limit > ListTenantsUseCase.MAX_LIMIT) {
            throw new InvalidTenantError(
                `limit must be an integer between 1 and ${ListTenantsUseCase.MAX_LIMIT}`
            );
        }

        const { items, total } = await this.tenantRepository.list({
            skip: (page -1) * limit,
            take: limit
        });

        return {
            items,
            total,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit))
        }
    }
}