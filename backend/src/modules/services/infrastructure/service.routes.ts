import { type RequestHandler, Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { CreateServiceUseCase } from '../application/uses-cases/CreateServiceUseCase';
import { ListServicesByTenantUseCase } from '../application/uses-cases/ListServicesByTenantUseCase';
import { UpdateServiceUseCase } from '../application/uses-cases/UpdateServiceUseCase';
import { PrismaServiceRepository } from './PrismaServiceRepository';
import { ServiceController } from './ServiceController';


export function createServiceRouter(
    prisma: PrismaClient,
    authMiddleware: RequestHandler,
) : Router {
    const repository = new PrismaServiceRepository(prisma);
    const controller = new ServiceController(
        new CreateServiceUseCase(repository),
        new ListServicesByTenantUseCase(repository),
        new UpdateServiceUseCase(repository),
        );

    const router = Router();

    router.post('/', authMiddleware, controller.create);
    router.get('/', authMiddleware, controller.list);
    router.put('/:id', authMiddleware, controller.update);

    return router;
}