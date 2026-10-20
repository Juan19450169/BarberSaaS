import { PrismaClient, type Tenant as PrismaTenant } from '@prisma/client';
import { type ITenantRepository } from '../domain/ITenantRepository';
import { Tenant } from '../domain/Tenant';


export class PrismaTenantRepository implements ITenantRepository {
    constructor(private readonly prisma: PrismaClient) {}

    async findById(id: string): Promise<Tenant | null> {
    const row = await this.prisma.tenant.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
    }

    async findBySlug(slug: string): Promise<Tenant | null> {
    const row = await this.prisma.tenant.findUnique({ where: { slug } });
    return row ? this.toDomain(row) : null;
    }

    private toDomain(row: PrismaTenant): Tenant {
    return Tenant.restore({
        id: row.id,
        name: row.name,
        slug: row.slug,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
    });
    }
}