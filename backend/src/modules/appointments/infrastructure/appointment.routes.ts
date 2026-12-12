import { Router, type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import { authMiddleware as defaultAuthMiddleware } from '../../auth';
import { CancelAppointmentUseCase } from '../application/uses-cases/CancelAppointmentUseCase';
import { CompleteAppointmentUseCase } from '../application/uses-cases/CompleteAppointmentUseCase';
import { CreateAppointmentUseCase } from '../application/uses-cases/CreateAppointmentUseCase';
import { ListAppointmentsByTenantUseCase } from '../application/uses-cases/ListAppointmentsByTenantUseCase';
import { AppointmentController, getAuthUser } from './AppointmentController';
import { PrismaAppointmentLookups } from './PrismaAppointmentLookups';
import { PrismaAppointmentRepository } from './PrismaAppointmentRepository';

const STAFF_ROLES = ['OWNER', 'ADMIN', 'RECEPTIONIST'] as const;

const ROLES = {
  create: [...STAFF_ROLES, 'CUSTOMER'],
  list: [...STAFF_ROLES, 'BARBER', 'CUSTOMER'],
  cancel: [...STAFF_ROLES, 'CUSTOMER'],
  complete: [...STAFF_ROLES, 'BARBER'],
} as const satisfies Record<string, readonly string[]>;

const requireRoles =
  (allowed: readonly string[]): RequestHandler =>
  (req: Request, res: Response, next: NextFunction): void => {
    const user = getAuthUser(req);
    if (!user) {
      res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Autenticación requerida' } });
      return;
    }
    if (!allowed.includes(user.role)) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Rol sin permisos para esta operación' } });
      return;
    }
    next();
  };

export function createAppointmentRouter(
  client: PrismaClient,
  authenticate: RequestHandler = defaultAuthMiddleware,
): Router {
  const repository = new PrismaAppointmentRepository(client);
  const lookups = new PrismaAppointmentLookups(client);

  const controller = new AppointmentController(
    new CreateAppointmentUseCase(repository, lookups),
    new CancelAppointmentUseCase(repository),
    new CompleteAppointmentUseCase(repository, lookups),
    new ListAppointmentsByTenantUseCase(repository),
  );

  const router = Router();
  router.use(authenticate);

  router.post('/', requireRoles(ROLES.create), controller.create);
  router.get('/', requireRoles(ROLES.list), controller.list);
  router.patch('/:id/cancel', requireRoles(ROLES.cancel), controller.cancel);
  router.patch('/:id/complete', requireRoles(ROLES.complete), controller.complete);

  return router;
}