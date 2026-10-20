import { PrismaClient, Prisma } from '@prisma/client';
import {
  type CreateServiceData,
  type IServiceRepository,
  type UpdateServiceData,
} from '../domain/IServiceRepository';
import { Service } from '../domain/Service';

type ServiceRecord = {
    id:             string;
    tenantId:       string;
    name:           string;
    description:    string | null;
    durationMin:    number;
    price:          Prisma.Decimal | number;
    isActive:       boolean;
    createdAt:      Date;
    updatedAt:      Date;
};

export class PrismaServiceRepository implements IServiceRepository {
    constructor(private readonly prisma: PrismaClient) {}

    async create(data: CreateServiceData): Promise<Service> {
    const record = await this.prisma.service.create({
        data: {
        tenantId: data.tenantId,
        name: data.name,
        description: data.description,
        durationMin: data.durationMin,
        price: data.price,
    },
    });
    return this.toDomain(record);
}

    async findById(id: string, tenantId: string): Promise<Service | null> {
    const record = await this.prisma.service.findFirst({ where: { id, tenantId } });
    return record ? this.toDomain(record) : null;
    }

    async listByTenant(tenantId: string, onlyActive = false): Promise<Service[]> {
    const records = await this.prisma.service.findMany({
        where: { tenantId, ...(onlyActive ? { isActive: true } : {}) },
        orderBy: { createdAt: 'desc' },
    });
    return records.map((r) => this.toDomain(r));
}

    async update(id: string, tenantId: string, data: UpdateServiceData): Promise<Service | null> {
    const result = await this.prisma.service.updateMany({ where: { id, tenantId }, data });
    if (result.count === 0) return null;
    return this.findById(id, tenantId);
}

    async toggleActive(id: string, tenantId: string, isActive: boolean): Promise<Service | null> {
    return this.update(id, tenantId, { isActive });
}

    async delete(id: string, tenantId: string): Promise<boolean> {
    const result = await this.prisma.service.deleteMany({ where: { id, tenantId } });
    return result.count > 0;
}

    private toDomain(record: ServiceRecord): Service {
    return Service.create({
        id: record.id,
        tenantId: record.tenantId,
        name: record.name,
        description: record.description,
        durationMin: record.durationMin,
        price: typeof record.price === 'number' ? record.price : Number(record.price),
        isActive: record.isActive,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
        });
    }
}