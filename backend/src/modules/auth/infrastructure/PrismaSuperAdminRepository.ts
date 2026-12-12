import { Prisma, type PrismaClient, type SuperAdmin as SuperAdminModel } from '@prisma/client';
import type { ISuperAdminRepository } from '../domain/ISuperAdminRepository';
import { SuperAdmin } from '../domain/SuperAdmin';

export type SuperAdminRepositoryErrorCode = 
| 'EMAIL_ALREADY_EXISTS'
| 'PERSISTENCE_FAILED';

export class SuperAdminRepositoryError extends Error {
    constructor( 
        public readonly code: SuperAdminRepositoryErrorCode,
        message: string,
        public readonly cause?: unknown,
    ){
        super(message);
        this.name = 'SuperAdminRepositoryError';
    }
}

export class PrismaSuperAdminRepository implements ISuperAdminRepository {
    constructor( private readonly prisma: PrismaClient){}

    async findByEmail(email: string): Promise<SuperAdmin | null> {
        try {
            const row = await this.prisma.superAdmin.findUnique({
                where: {
                    email: email.trim().toLowerCase(),
                }
            });
            return row ? this.toDomain(row) : null;
        } catch (error: unknown) {
            throw this.toRepositoryError(error, 'Failed to find superAdmin by email');
        }
    }
    async save(superAdmin: SuperAdmin): Promise <void>{
        const { id, email, passwordHash, name, createdAt, updatedAt } = superAdmin.toPrimitives();

        try {
            await this.prisma.superAdmin.upsert({
                where: { id },
                create: { id, email, passwordHash, name, createdAt, updatedAt },
                update: { email, passwordHash, name, updatedAt}
            });
        } catch (error: unknown) {
            throw this.toRepositoryError(error, 'Failed to save superAdmin');
        }
    }

    private toDomain(row: SuperAdminModel): SuperAdmin {
        return SuperAdmin.create({
            id: row.id,
            email: row.email,
            passwordHash: row.passwordHash,
            name: row.name,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
        });
    }

    private toRepositoryError(error: unknown, fallbackMessage: string): SuperAdminRepositoryError {
        if(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            return new SuperAdminRepositoryError(
                'EMAIL_ALREADY_EXISTS',
                'SuperAdmin email already registered',
                error,
            );
        }

        return new SuperAdminRepositoryError('PERSISTENCE_FAILED', fallbackMessage, error);
    }
}