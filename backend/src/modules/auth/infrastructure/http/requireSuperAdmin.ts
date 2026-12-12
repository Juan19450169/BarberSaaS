import type { NextFunction, Request, RequestHandler, Response } from 'express';
import {
    ExpiredTokenError,
    InsufficientTokenPermissionsError,
    InvalidTokenError,
    type ITokenManager, 
    type SuperAdminTokenPayload
} from '../../application/ports/ITokenManager';
import { JwtTokenManager } from '../JwtTokenManager';
import { SuperAdmin } from '../../domain/SuperAdmin';

export interface AuthenticatedSuperAdmin {
    readonly id: string;
    readonly role: SuperAdminTokenPayload['role'];
    readonly type: SuperAdminTokenPayload['type'];
}

declare module 'express-serve-static-core' {
    interface Request {
        SuperAdmin?: AuthenticatedSuperAdmin;
    }
}

const BEARER_REGEX = /^Bearer\s+(\S+)$/i;

function sendError(res: Response, status: number, code: string, message: string): void {
    if(status === 401){
        res.setHeader('WWW-Authenticate', 'Bearer');
    }

    res.status(status).json({error: { code, message } });
}

export function createRequireSuperAdminMiddleware(
    resolveTokenManager: () => ITokenManager,
): RequestHandler {
    return(req: Request, res: Response, next: NextFunction): void => {
        const authorization = req.header('authorization');
        const match = authorization !== undefined ? BEARER_REGEX.exec(authorization) : null;

        if (match === null || match[1] === undefined) {
            sendError(res, 401, 'TOKEN_MISSING', 'Bearer token is required.');
            return
        }

        let payload: SuperAdminTokenPayload;

        try {
            payload = resolveTokenManager().verifySuperAdminToken(match[1]);
        } catch (error: unknown) {
            if(error instanceof ExpiredTokenError) {
                sendError(res, 401, 'TOKEN_EXPIRED', error.message);
                return;
            }
            if(error instanceof InvalidTokenError) {
                sendError(res, 401, 'INVALID_TOKEN', error.message);
                return;
            }
            if (error instanceof InsufficientTokenPermissionsError) {
                sendError(res, 403, 'INSUFFICIENT_PERMISSIONS', error.message);
                return;
            }
            next(error);
            return;
        }

        req.SuperAdmin = {
            id: payload.sub,
            role: payload.role,
            type: payload.type
        };

        next();
    };
}

let tokenManagerInstance: ITokenManager | null = null;

function getTokenManager(): ITokenManager {
    if(tokenManagerInstance === null) {
        tokenManagerInstance = JwtTokenManager.fromEnv();
    }

    return tokenManagerInstance;
}

export const requireSuperAdminMiddleware: RequestHandler =
createRequireSuperAdminMiddleware(getTokenManager);