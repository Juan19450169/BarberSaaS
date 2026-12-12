import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireSuperAdminMiddleware } from '../../../auth/infrastructure/http/requireSuperAdmin';
import { RegisterTenantUseCase } from '../../application/uses-case/RegisterTenantUseCase';
import { ListTenantsUseCase } from '../../application/uses-case/ListTenantUseCase';
import { GetTenantByIdUseCase } from '../../application/uses-case/GetTenantByIdUseCase';
import { UpdateTenantStatusUseCase } from '../../application/uses-case/UpdateTenantStatusUseCase';
import { PrismaTenantRepository } from '../PrismaTenantRepository';
import { SuperAdminTenantController } from './SuperAdminTenantController';

export function createSuperAdminTenantRouter(prisma: PrismaClient): Router {
    const router = Router();

    const tenantRepository = new PrismaTenantRepository(prisma);
    const controller = new SuperAdminTenantController(
        new RegisterTenantUseCase(prisma, tenantRepository),
        new ListTenantsUseCase(tenantRepository),
        new GetTenantByIdUseCase(tenantRepository),
        new UpdateTenantStatusUseCase(tenantRepository),
    );

    router.use(requireSuperAdminMiddleware);

    router.post('/', controller.create);
    router.get('/', controller.list);
    router.get('/:id', controller.getById);
    router.patch('/:id/status', controller.updateStatus);

    return router;

}