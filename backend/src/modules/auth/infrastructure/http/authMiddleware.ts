import type { NextFunction, Request, RequestHandler, Response } from 'express';
import {
  ExpiredTokenError,
  InvalidTokenError,
  type ITokenManager,
  type TokenPayload,
} from '../../application/ports/ITokenManager';
import { JwtTokenManager } from '../JwtTokenManager';
import { prisma } from '../../../../config/prisma';

declare module 'express-serve-static-core' {
  interface Request {
    user?: TokenPayload;
  }
}

const TENANT_HEADER = 'x-tenant-id';
const BEARER_REGEX = /^Bearer\s+(\S+)$/i;

function sendError(res: Response, status: number, code: string, message: string): void {
  if (status === 401) {
    res.setHeader('WWW-Authenticate', 'Bearer');
  }
  res.status(status).json({ error: { code, message } });
}

export type TenantActiveChecker = (tenantId: string) => Promise<boolean>;

export function createAuthMiddleware(
  resolveTokenManager: () => ITokenManager,
  checkTenantActive?: TenantActiveChecker,
): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const authorization = req.header('authorization');
    const match = authorization !== undefined ? BEARER_REGEX.exec(authorization) : null;

    if (match === null || match[1] === undefined) {
      sendError(res, 401, 'MISSING_TOKEN', 'Bearer token is required');
      return;
    }

    let payload: TokenPayload;

    try {
      payload = resolveTokenManager().verifyToken(match[1]);
    } catch (error: unknown) {
      if (error instanceof ExpiredTokenError) {
        sendError(res, 401, 'TOKEN_EXPIRED', error.message);
        return;
      }
      if (error instanceof InvalidTokenError) {
        sendError(res, 401, 'INVALID_TOKEN', error.message);
        return;
      }
      next(error);
      return;
    }

    const headerTenantId = req.header(TENANT_HEADER)?.trim();
    if (headerTenantId && headerTenantId !== payload.tenantId) {
      sendError(res, 403, 'TENANT_MISMATCH', 'Token does not belong to the requested tenant');
      return;
    }

    if (checkTenantActive !== undefined) {
      try {
        const isActive = await checkTenantActive(payload.tenantId);
        if (!isActive) {
          sendError(
            res,
            403,
            'TENANT_NOT_ACTIVE',
            'La barbería se encuentra inactiva o suspendida.',
          );
          return;
        }
      } catch (error: unknown) {
        next(error);
        return;
      }
    }

    req.user = {
      userId: payload.userId,
      tenantId: payload.tenantId,
      role: payload.role,
    };

    next();
  };
}

let tokenManagerInstance: ITokenManager | null = null;

function getTokenManager(): ITokenManager {
  if (tokenManagerInstance === null) {
    tokenManagerInstance = JwtTokenManager.fromEnv();
  }
  return tokenManagerInstance;
}

const defaultCheckTenantActive: TenantActiveChecker = async (tenantId: string) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { status: true },
  });
  return tenant?.status === 'ACTIVE';
};

export const authMiddleware: RequestHandler = createAuthMiddleware(
  getTokenManager,
  defaultCheckTenantActive,
);