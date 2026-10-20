import type { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { PrismaTenantRepository } from "../PrismaTenantRepository";
import { TenantController } from "./TenantController";
import { RegisterTenantUseCase } from "../../application/uses-case/RegisterTenantUseCase";
import { GetTenantByIdUseCase } from '../../application/uses-case/GetTenantByIdUseCase';
import { authMiddleware } from "../../../auth";

export function createTenantRouter(prisma: PrismaClient): Router {
    const router = Router();

    const tenantRepository = new PrismaTenantRepository(prisma);
    const controller = new TenantController(
        new RegisterTenantUseCase(prisma, tenantRepository),
        new GetTenantByIdUseCase(tenantRepository)
    );

    router.post('/register', controller.register);
    router.get('/me', authMiddleware, controller.me);

    return router;
}