import type { UserRole } from "../../domain/User";

export interface TokenPayload {
    readonly userId: string;
    readonly tenantId: string;
    readonly role: UserRole;
}

export interface SuperAdminTokenPayload {
    readonly sub: string;
    readonly role: 'SUPERADMIN';
    readonly type: 'SUPERADMIN_GLOBAL';
}

export class InvalidTokenError extends Error {
    constructor(message = 'Invalid token', public readonly cause?: unknown){
        super(message);
        this.name = 'InvalidTokenError';
    }
}

export class ExpiredTokenError extends Error {
    constructor(message = 'Token expired', public readonly cause?: unknown) {
        super(message);
        this.name = 'ExpiredTokenError';
    }
}
export class InsufficientTokenPermissionsError extends Error {
    constructor(message = 'Inssuficient permissions', public readonly cause?: unknown) {
        super(message);
        this.name = 'InsufficientTokenPermissionsError';
    }
}

export interface ITokenManager {
    generateToken(payload: TokenPayload): string;

    /**
   * @throws {ExpiredTokenError} si el token expiró.
   * @throws {InvalidTokenError} si la firma o el contenido no son válidos.
   * @throws {InsufficientTokenPermissionsError} si el token es válido pero no es SUPERADMIN / SUPERADMIN_GLOBAL.
   *  (incluye tokens SuperAdmin, que no tienen tenantId).
   */ 
    verifyToken(token: string): TokenPayload;

    generateSuperAdminToken(payload: SuperAdminTokenPayload): string;

    /**
     * @throws { ExpiredTokenError } si el token expiró.
     * @throws { InvalidTokenError } si no es un token SUPERADMIN_GLOBAL válido.
     */
    verifySuperAdminToken(token: string): SuperAdminTokenPayload;
}