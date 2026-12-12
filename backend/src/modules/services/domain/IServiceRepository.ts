import { Service } from './Service';

export interface CreateServiceData {
    tenantId:       string;
    name:           string;
    description:    string | null;
    durationMin:    number;
    price:          number;
}

export interface UpdateServiceData {
    name?:          string;
    description?:   string | null;
    durationMin?:   number;
    price?:         number;
    isActive?:      boolean; 
}

export interface IServiceRepository {
    create(data: CreateServiceData): Promise<Service>;
    findById(id: string, tenantId: string): Promise <Service | null>;
    listByTenant(tenantId: string, onlyActive?: boolean): Promise<Service[]>;
    update(id: string, tenantId: string, data: UpdateServiceData): Promise<Service | null>;
    toggleActive(id: string, tenantId: string, isActive: boolean): Promise<Service | null>;
    delete(id: string, tenantId: string): Promise<boolean>;
}