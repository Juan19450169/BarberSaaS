import { Router } from 'express';
import type { PrismaClient } from "@prisma/client/extension";
import { PrismaUserRepository } from "../PrismaUserRepository";
import { BcryptPasswordHasher } from "../BcryptPasswordHasher";
import { JwtTokenManager } from "../JwtTokenManager";
import { LoginUserUseCase } from "../../application/uses-case/LoginUserUseCase";
import { AuthController } from './AuthController';
import { RegisterSuperAdminUseCase } from '../../application/uses-case/RegisterSuperAdminUseCase';
import { PrismaSuperAdminRepository } from '../PrismaSuperAdminRepository';
import { SuperAdminController } from './SuperAdminController';
import { LoginSuperAdminUseCase } from '../../application/uses-case/LoginSuperAdminUseCase';

export function createAuthRouter(prisma: PrismaClient): Router {
    const userRepository = new PrismaUserRepository(prisma);
    const superAdminRepository = new PrismaSuperAdminRepository(prisma);
    const passwordHasher = new BcryptPasswordHasher();
    const tokenManager = JwtTokenManager.fromEnv();

    const loginUserUseCase = new LoginUserUseCase(
        userRepository,
        passwordHasher,
        tokenManager,
        {
            isTenantActive: async (tenantId: string): Promise<boolean> => {
                const tenant = await prisma.tenant.findUnique({
                    where: { id: tenantId },
                    select: { status: true },
                });
                return tenant?.status === 'ACTIVE';
            },
        },
    );

    const registerSuperAdminUseCase = new RegisterSuperAdminUseCase(
        superAdminRepository,
        passwordHasher
    );

    const loginSuperAdminUseCase = new LoginSuperAdminUseCase(
        superAdminRepository,
        passwordHasher,
        tokenManager,
    )

    const authController = new AuthController(
        loginUserUseCase,
        async (slug: string): Promise<string | null> => {
            const tenant = await prisma.tenant.findUnique({
                where: { slug },
                select: { id: true },
            });
            return tenant?.id ?? null;
        },
    );
        const superAdminController = new SuperAdminController(
        registerSuperAdminUseCase,
        loginSuperAdminUseCase,
        process.env.SUPERADMIN_REGISTRATION_KEY,
    );

    const router = Router();

    router.post('/login', authController.login);
    router.post('/superadmin/register', superAdminController.register);
    router.post('/superadmin/login', superAdminController.login);

    return router;
}