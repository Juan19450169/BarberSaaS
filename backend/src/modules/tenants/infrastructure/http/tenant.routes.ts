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
    router.get('/by-slug/:slug', async (req, res, next) => {
        try {
            const slug = String(req.params.slug ?? '').trim().toLowerCase();
            const tenant = await prisma.tenant.findUnique({
                where: { slug },
                select: { id: true, name: true, slug: true, status: true },
            });
            if (!tenant) {
                res.status(404).json({
                    error: { code: 'TENANT_NOT_FOUND', message: 'Barbería no encontrada' },
                });
                return;
            }
            res.status(200).json(tenant);
        } catch (err) {
            next(err);
        }
    });

    return router;
}