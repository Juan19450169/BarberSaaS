import jsonwebtoken, { type JwtPayload } from 'jsonwebtoken'
import {
    ExpiredTokenError,
    InsufficientTokenPermissionsError,
    InvalidTokenError,
    type ITokenManager,
    type SuperAdminTokenPayload,
    type TokenPayload
} from '../application/ports/ITokenManager';
import { USER_ROLES, type UserRole } from '../domain/User';

const ALGORITHM = 'HS256' as const;
const MIN_SECRET_LENGTH = 32;
const DEFAULT_EXPIRES_IN_SECONDS = 15* 60;
const SUPERADMIN_ROLE = 'SUPERADMIN' as const;
const SUPERADMIN_TOKEN_TYPE = 'SUPERADMIN_GLOBAL' as const;

export interface JwtTokenManagerConfig {
    readonly secret : string;
    readonly expiresInSeconds: number;
    readonly issuer?: string;
}

export class JwtTokenManager implements ITokenManager {
    constructor(private readonly config: JwtTokenManagerConfig) {
        if (config.secret.length < MIN_SECRET_LENGTH) {
            throw new Error(
                `JWT secret must be at least ${MIN_SECRET_LENGTH} characters long`,
            );
        }
        if (!Number.isInteger(config.expiresInSeconds) || config.expiresInSeconds <= 0) {
            throw new Error('JWR expiresInSeconds must be a positive integer');
        }
    }

    static fromEnv(env: NodeJS.ProcessEnv = process.env): JwtTokenManager {
        const secret = env.JWT_SECRET;
        if(secret === undefined || secret === '') {
            throw new Error('JWT_SECRET environment variable is not defined');
        }

        const rawExpiration = env.JWT_EXPIRES_IN_SECONDS;
        //const parsedExpiration = rawExpiration ? Number(rawExpiration) : NaN;
        const expiresInSeconds =
        rawExpiration === undefined || rawExpiration === ''
        ? DEFAULT_EXPIRES_IN_SECONDS
        : Number(rawExpiration);

    return new JwtTokenManager({
        secret,
        expiresInSeconds,
        issuer: process.env.JWT_ISSUER ?? 'barbersaas-api',
        });
    }

    generateToken(payload: TokenPayload): string {
        return jsonwebtoken.sign(
            {tenantId: payload.tenantId, role: payload.role },
            this.config.secret,
            {
                algorithm: ALGORITHM,
                subject: payload.userId,
                expiresIn: this.config.expiresInSeconds,
                ...(this.config.issuer !== undefined && { issuer: this.config.issuer }),
            },
        );
    }

    generateSuperAdminToken(payload: SuperAdminTokenPayload): string {
        return jsonwebtoken.sign(
            {role: payload.role, type: payload.type },
            this.config.secret,
            {
                algorithm: ALGORITHM,
                subject: payload.sub,
                expiresIn: this.config.expiresInSeconds,
                ...(this.config.issuer !== undefined && { issuer: this.config.issuer }),
            }
        )
    }

    verifyToken(token: string): TokenPayload {
        return this.toPayload(this.decode(token));
    }

    verifySuperAdminToken(token: string): SuperAdminTokenPayload {
        return this.toSuperAdminPayload(this.decode(token));
    }

    private decode(token: string): string | JwtPayload {

    try {
        return jsonwebtoken.verify(token, this.config.secret, {
        algorithms: [ALGORITHM],
        ...(this.config.issuer !== undefined && { issuer: this.config.issuer }),
        });
    } catch (error: unknown) {
        if (error instanceof jsonwebtoken.TokenExpiredError) {
        throw new ExpiredTokenError('Token expired', error);
        }
        throw new InvalidTokenError('Invalid token', error);
    }
}

    private toPayload(decoded: string | JwtPayload): TokenPayload {
    if (typeof decoded === 'string') {
        throw new InvalidTokenError('Malformed token payload');
    }

    const { sub, tenantId, role } = decoded as JwtPayload & {
        tenantId?: unknown;
        role?: unknown;
    };

    if (typeof sub !== 'string' || sub === '') {
        throw new InvalidTokenError('Token subject is missing');
    }
    if (typeof tenantId !== 'string' || tenantId === '') {
        throw new InvalidTokenError('Token tenantId is missing');
    }
    if (!this.isUserRole(role)) {
        throw new InvalidTokenError('Token role is invalid');
    }

    return { userId: sub, tenantId, role };
    }

    private toSuperAdminPayload(decoded: string | JwtPayload): SuperAdminTokenPayload {
        if(typeof decoded === 'string') {
            throw new InvalidTokenError('Malformed token payload');
        }

        const { sub, role, type } = decoded as JwtPayload & {
            role?: unknown;
            type?: unknown;
        };

        if (typeof sub !== 'string' || sub === '') {
            throw new InvalidTokenError('Token subject is missing');
        }

        if (role !== SUPERADMIN_ROLE || type !== SUPERADMIN_TOKEN_TYPE) {
            throw new InsufficientTokenPermissionsError();
        }

        return { sub, role: SUPERADMIN_ROLE, type: SUPERADMIN_TOKEN_TYPE}
    }

    private isUserRole(value: unknown): value is UserRole {
    return (
        typeof value === 'string' &&
        (USER_ROLES as readonly string[]).includes(value)
    );
    }
}

