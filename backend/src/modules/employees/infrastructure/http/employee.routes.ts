import { Router, type RequestHandler } from 'express';
import type { PrismaClient } from '@prisma/client';
import { createAuthFacade } from '../../../auth';
import { createBarberFacade } from '../../../barbers';
import { CreateEmployeeUseCase } from '../../application/use-cases/CreateEmployeeUseCase';
import { GetEmployeeByIdUseCase } from '../../application/use-cases/GetEmployeeByIdUseCase';
import { ListEmployeesUseCase } from '../../application/use-cases/ListEmployeesUseCase';
import { UpdateEmployeeStatusUseCase } from '../../application/use-cases/UpdateEmployeeStatusUseCase';
import { MANAGER_ROLES } from '../../domain/EmployeeRolPolicy'; 
import { AuthFacadeAdapter } from '../adapters/AuthFacadeAdapter';
import { BarberFacadeAdapter } from '../adapters/BarberFacadeAdapter';
import { PrismaUnitOfWork } from '../adapters/PrismaUnitOfWork';
import { EmployeeController } from './EmployeeController';

export interface CreateEmployeeRouterDeps {
    readonly prisma: PrismaClient;
    readonly authMiddleware: RequestHandler;
}

const requireRoles =
    (...allowed: readonly string[]): RequestHandler =>
    (req, res, next) => {
    const role = req.user?.role;
    if (role === undefined || !allowed.includes(role)) {
        res.status(403).json({
        error: { code: 'INSUFFICIENT_PERMISSIONS', message: 'You do not have permission to perform this action' },
        });
        return;
    }
    next();
    };

export const createEmployeeRouter = ({ prisma, authMiddleware }: CreateEmployeeRouterDeps): Router => {
    const auth = new AuthFacadeAdapter(createAuthFacade(prisma));
    const barbers = new BarberFacadeAdapter(createBarberFacade(prisma));
    const uow = new PrismaUnitOfWork(prisma);

    const controller = new EmployeeController(
    new CreateEmployeeUseCase(uow, auth, barbers),
    new ListEmployeesUseCase(auth, barbers),
    new GetEmployeeByIdUseCase(auth, barbers),
    new  UpdateEmployeeStatusUseCase(uow, auth, barbers)
    );

    const router = Router();
    const managersOnly = requireRoles(...MANAGER_ROLES);

    router.use(authMiddleware);

    router.post('/', managersOnly, controller.create);
    router.get('/', managersOnly, controller.list);
  // OWNER/ADMIN o el propio usuario (incl. alias 'me'): la regla se aplica en GetEmployeeByIdUseCase.
    router.get('/:id', controller.getById);
    router.patch('/:id/status', managersOnly, controller.updateStatus)

    return router;
};