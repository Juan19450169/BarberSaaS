import type { UserRole } from "../../domain/User";

export interface TokenPayload {
    readonly userId: string;
    readonly tenantId: string;
    readonly role: UserRole;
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

export interface ITokenManager {
    generateToken(payload: TokenPayload): string;

    /**
   * @throws {ExpiredTokenError} si el token expiró.
   * @throws {InvalidTokenError} si la firma o el contenido no son válidos.
   */
    verifyToken(token: string): TokenPayload;
}