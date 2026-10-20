import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { Prisma, PrismaClient, Role } from '@prisma/client';
import { type ITenantRepository } from "../../domain/ITenantRepository";
import {
    InvalidTenantError,
    Tenant,
    TenantAlreadyExistsError
} from '../../domain/Tenant';

export interface RegisterTenantInput {
    readonly tenantName: string;
    readonly slug: string;
    readonly ownerEmail: string;
    readonly ownerPassword: string;
}

export interface RegisterTenantOutput {
    readonly tenant: Tenant;
    readonly owner: {
        readonly id: string;
        readonly email: string;
        readonly role: Role;
        readonly tenantId: string;
    };
}

export class RegisterTenantUseCase {
    private static readonly BCRYPT_ROUNDS = 12;
    private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    constructor(
        private readonly prisma: PrismaClient,
        private readonly tenantRepository: ITenantRepository,
    ){}

    async execute(input: RegisterTenantInput): Promise<RegisterTenantOutput>{
        const email = input.ownerEmail.trim().toLowerCase();

        if(!RegisterTenantUseCase.EMAIL_REGEX.test(email)) {
            throw new InvalidTenantError('ownerEmail is not a valid email');
        }
        if(input.ownerPassword.length < 8 || input.ownerPassword.length > 72) {
            throw new InvalidTenantError('owner password must be between 8 and 72 characters');
        }

        const tenantId = randomUUID();
        const tenant = Tenant.create({
            id: tenantId,
            name: input.tenantName,
            slug: input.slug
        });

        if (await this.tenantRepository.findBySlug(tenant.slug)) {
            throw new TenantAlreadyExistsError(tenant.slug);
        }

        const passwordHash = await bcrypt.hash(
            input.ownerPassword, 
            RegisterTenantUseCase.BCRYPT_ROUNDS,
        );

        try {
            const { tenantRow, userRow } = await this.prisma.$transaction(async (tx) => {
                const tenantRow = await tx.tenant.create({
                    data: {id: tenant.id, name: tenant.name, slug: tenant.slug },
                });
                const userRow = await tx.user.create({
                    data: {
                        tenantId: tenantRow.id,
                        email,
                        passwordHash,
                        role: Role.OWNER
                    },
                });
                return { tenantRow, userRow };
            });

            return {
                tenant: Tenant.restore({
                    id: tenantRow.id,
                    name: tenantRow.name,
                    slug: tenantRow.slug,
                    createdAt: tenantRow.createdAt,
                    updatedAt: tenantRow.updatedAt
                }),
                owner: {
                    id: userRow.id,
                    email: userRow.email,
                    role: userRow.role,
                    tenantId: userRow.tenantId
                },
            };
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError && 
                error.code === 'P2002'
            ) {
                throw new TenantAlreadyExistsError(tenant.slug);
            }
            throw error;
        }
    }
}