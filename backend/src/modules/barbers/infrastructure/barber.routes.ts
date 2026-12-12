import type { PrismaClient } from "@prisma/client";
import { Router, type Request, type RequestHandler } from "express";
import { ListBarbersByTenantUseCase } from "../application/uses-case/ListBarberByTenantUseCase";
import { SetBarberScheduleUseCase } from "../application/uses-case/SetBarberScheduleUseCase";
import { BarberController } from "./BarberController";
import { PrismaBarberRepository } from "./PrismaBarberRepository";

export interface BarberRouterDeps {
  readonly prisma: PrismaClient;
  readonly authMiddleware: RequestHandler;
}

type AuthenticatedRequest = Request & {
  user?: { userId: string; tenantId: string; role: string };
};

const requireRoles =
  (...allowed: readonly string[]): RequestHandler =>
  (req, res, next): void => {
    const user = (req as AuthenticatedRequest).user;
    if (user === undefined || !allowed.includes(user.role)) {
      res.status(403).json({
        error: { code: "FORBIDDEN", message: "No tienes permisos para realizar esta acción" },
      });
      return;
    }
    next();
  };

// app.use("/api/barbers", createBarberRouter({ prisma, authMiddleware }));
export function createBarberRouter(deps: BarberRouterDeps): Router {
  const repository = new PrismaBarberRepository(deps.prisma);
  const controller = new BarberController(
    new ListBarbersByTenantUseCase(repository),
    new SetBarberScheduleUseCase(repository),
  );

  const router = Router();
  const adminRoles = requireRoles("OWNER", "ADMIN");
  const viewBarberRoles = requireRoles("OWNER", "ADMIN", "BARBER", "RECEPTIONIST", "CUSTOMER");

  router.get("/", deps.authMiddleware, viewBarberRoles, controller.listBarbers);
  router.put("/:id/schedules", deps.authMiddleware, adminRoles, controller.setSchedules);

  return router;
}