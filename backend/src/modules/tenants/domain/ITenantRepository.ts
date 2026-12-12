import { Tenant } from './Tenant';

export interface ListTenantsParams {
    readonly skip: number;
    readonly take: number;
}

export interface PaginatedTenants {
    readonly items: Tenant[];
    readonly total: number;
}

export interface ITenantRepository {
    findById(id: string): Promise<Tenant | null>;
    findBySlug(slug: string): Promise<Tenant | null>;
    list(params: ListTenantsParams): Promise<PaginatedTenants>;
    updateStatus(id: string, status: string): Promise<Tenant>;
}