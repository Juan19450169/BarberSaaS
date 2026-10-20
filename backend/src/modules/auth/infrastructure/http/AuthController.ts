import type { Request, Response } from 'express';
import { 
    InvalidCredentialsError,
    type LoginUserInput,
    type LoginUserUseCase,
    UserNotActiveError } from '../../application/uses-case/LoginUserUseCase';
import { 
    type RegisterUserInput,
    type RegisterUserUseCase,
    UserAlreadyExistsError,
    WeakPasswordError } from '../../application/uses-case/RegisterUserUseCase';
import { InvalidUserError, USER_ROLES, type UserRole } from '../../domain/User';
import { UserRepositoryError } from '../PrismaUserRepository';

const TENANT_HEADER = 'x-tenant-id';
const BCRYPT_MAX_INPUT_BYTES = 72;

class RequestValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'RequestValidationError';
    }
}

interface ErrorResponseBody {
    readonly error: {
        readonly code: string;
        readonly message: string;
    };
}

export class AuthController {
    constructor(
        private readonly registerUserUseCase: RegisterUserUseCase,
        private readonly loginUserUseCase: LoginUserUseCase,
    ){}

    register = async (req: Request, res: Response): Promise<void> => {
        try {
            const body = this.parseBody(req);

            const input: RegisterUserInput = {
                tenantId: this.resolveTenantId(req, body),
                email: this.readString(body, 'email'),
                password: this.readNewPassword(body),
                //SECURITY: SI ESTE ENPOINT ES PUBLICO, RESTRINGIR ROLES PRIVILEGIADOS

                role: this.readRole(body),
            };

            const output = await this.registerUserUseCase.execute(input);

            res.status(201).json(output);
        } catch (error: unknown) {
            this.handleError(res, error);
        }
    };

    login = async (req: Request, res: Response): Promise<void> => {
    try {
        const body = this.parseBody(req);

        const input: LoginUserInput = {
            tenantId: this.resolveTenantId(req, body),
            email: this.readString(body, 'email'),
            password: this.readString(body, 'password'),
        };

        const output = await this.loginUserUseCase.execute(input);

        res.status(200).json(output);
    } catch (error: unknown) {
        this.handleError(res, error);
        }
    };

    private parseBody(req: Request): Record<string, unknown>{
        const body: unknown = req.body;

        if (typeof body !== 'object' || body === null || Array.isArray(body)) {
            throw new RequestValidationError('Request body must be a JSON object');
        }

        return body as Record<string, unknown>;
    }

    private resolveTenantId(req: Request, body: Record<string, unknown>): string {
        const fromHeader = req.header(TENANT_HEADER)?.trim();
        const rawBodyTenant = body['tenatId'];
        const fromBody = 
        typeof rawBodyTenant === 'string' ? rawBodyTenant.trim() : undefined;

        if (fromHeader && fromBody && fromHeader !== fromBody) {
            throw new RequestValidationError(
                `Header "${TENANT_HEADER}" and body "tenantId" do not match`
            );
        }

        const tenantId = fromHeader || fromBody;
        if (!tenantId) {
            throw new RequestValidationError(
            `Tenant id is required (header "${TENANT_HEADER}" or body "tenantId")`,
        );
    }

    return tenantId;
    }

    private readString(body: Record<string, unknown>, field: string): string {
    const value = body[field];

    if (typeof value !== 'string' || value.trim() === '') {
        throw new RequestValidationError(`Field "${field}" must be a non-empty string`);
    }

    return value;
    }

    private readNewPassword(body: Record<string, unknown>): string {
    const password = this.readString(body, 'password');

    if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_INPUT_BYTES) {
        throw new RequestValidationError(
        `Field "password" must not exceed ${BCRYPT_MAX_INPUT_BYTES} bytes`,
        );
    }

    return password;
    }

    private readRole(body: Record<string, unknown>): UserRole {
    const role = this.readString(body, 'role');

    if (!this.isUserRole(role)) {
        throw new RequestValidationError(
        `Field "role" must be one of: ${USER_ROLES.join(', ')}`,
        );
    }

    return role;
    }

    private isUserRole(value: string): value is UserRole {
    return (USER_ROLES as readonly string[]).includes(value);
    }

    private handleError(res: Response, error: unknown): void {
    if (
        error instanceof RequestValidationError ||
        error instanceof WeakPasswordError ||
        error instanceof InvalidUserError
    ) {
        this.sendError(res, 400, 'BAD_REQUEST', error.message);
        return;
    }

    if (error instanceof InvalidCredentialsError) {
        this.sendError(res, 401, 'INVALID_CREDENTIALS', error.message);
        return;
    }

    if (error instanceof UserNotActiveError) {
        this.sendError(res, 403, 'USER_NOT_ACTIVE', error.message);
        return;
    }

    if (error instanceof UserAlreadyExistsError) {
        this.sendError(res, 409, 'USER_ALREADY_EXISTS', error.message);
        return;
    }

    if (error instanceof UserRepositoryError && error.code === 'EMAIL_ALREADY_EXISTS') {
        this.sendError(res, 409, 'USER_ALREADY_EXISTS', error.message);
        return;
    }

    console.error('[AuthController] Unhandled error:', error);
    this.sendError(res, 500, 'INTERNAL_SERVER_ERROR', 'Internal server error');
    }

    private sendError(
    res: Response,
    status: number,
    code: string,
    message: string,
    ): void {
    const body: ErrorResponseBody = { error: { code, message } };
    res.status(status).json(body);
    }

}