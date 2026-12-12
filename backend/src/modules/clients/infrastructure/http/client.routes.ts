import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware, createAuthFacade, type UserRole } from '../../../auth';
import { ClientNotFoundError } from '../../application/ClientDto';
import { CreateClientUseCase } from '../../application/use-cases/CreateClientUseCase';
import { ListClientsUseCase } from '../../application/use-cases/ListClientsUseCase';
import {
    type ClientStatusWriter,
    UpdateClientStatusUseCase,
} from '../../application/use-cases/UpdateClientStatusUseCase';
import { ClientController } from './ClientController';

function requireRoles(...allowedRoles: readonly UserRole[]): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = req.user?.role;

    if (role === undefined || !allowedRoles.includes(role)) {
      res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'No tienes permiso para realizar esta acción' },
      });
      return;
    }

    next();
  };
}

export function createClientRouter(prisma: PrismaClient): Router {
    const authFacade = createAuthFacade(prisma);

    const statusWriter: ClientStatusWriter = {
        async updateStatus(tenantId, clientId, status): Promise<void> {
            const { count } = await prisma.user.updateMany({
                where: { id: clientId, tenantId, role: 'CUSTOMER' },
                data: { status }
            });

            if (count === 0){
                throw new ClientNotFoundError();
            }
        }
    };
    
    const controller = new ClientController(
        new ListClientsUseCase(authFacade),
        new CreateClientUseCase(authFacade),
        new UpdateClientStatusUseCase(authFacade, statusWriter)
    );

    const router = Router();

    router.use(authMiddleware);

    router.get('/', requireRoles('OWNER', 'ADMIN', 'RECEPTIONIST', 'BARBER'), controller.list);
    router.post('/', requireRoles('OWNER', 'ADMIN', 'RECEPTIONIST'), controller.create);
    router.patch('/:id/status', requireRoles('OWNER', 'ADMIN'), controller.updateStatus);

    return router;
}