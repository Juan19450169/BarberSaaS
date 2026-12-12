import { PrismaClient, type Tenant as PrismaTenant, Prisma } from '@prisma/client';
import { 
    type ITenantRepository,
    type ListTenantsParams,
    type PaginatedTenants
} from '../domain/ITenantRepository';
import { Tenant, TenantNotFoundError } from '../domain/Tenant';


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

    async list(params: ListTenantsParams): Promise <PaginatedTenants> {
        const [ rows, total ] = await this.prisma.$transaction([
            this.prisma.tenant.findMany({
                skip: params.skip,
                take: params.take,
                orderBy: { createdAt: 'desc' }
            }),
            this.prisma.tenant.count()
        ]);
        return { items: rows.map((row) => this.toDomain(row)), total };
    }

    async updateStatus(id: string, status: string): Promise<Tenant> {
    try {
        const row = await this.prisma.tenant.update({
        where: { id },
        data: { status: status as PrismaTenant['status'] },
        });
        return this.toDomain(row);
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new TenantNotFoundError(id);
        }
        throw error;
    }
}

    private toDomain(row: PrismaTenant): Tenant {
    return Tenant.restore({
        id: row.id,
        name: row.name,
        slug: row.slug,
        status: row.status,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
    });
    }
}