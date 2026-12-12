export interface Service {
    id: string;
    tenantId: string;
    name: string;
    description?: string;
    durationMinutes: number;
    price: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateServiceDto {
    name: string;
    description?: string;
    durationMinutes: number;
    price: number;
}

export interface UpdateServiceDto {
    name?: string;
    description?: string;
    durationMinutes?: number;
    price?: number;
    isActive?: boolean;
}

export interface UpdateServiceArg {
    id: string;
    body: UpdateServiceDto;
}

export interface ToggleServiceStateArg {
    id: string;
    isActive: boolean;
}

