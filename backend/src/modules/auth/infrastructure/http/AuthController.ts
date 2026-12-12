import type { Request, Response } from 'express';
import { 
    InvalidCredentialsError,
    type LoginUserInput,
    type LoginUserUseCase,
    TenantNotActiveError,
    UserNotActiveError } from '../../application/uses-case/LoginUserUseCase';


const TENANT_HEADER = 'x-tenant-id';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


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
        private readonly loginUserUseCase: LoginUserUseCase,
        private readonly resolveTenantBySlug?: (slug: string) => Promise<string | null>
    ){}

    login = async (req: Request, res: Response): Promise<void> => {
        try {
            const body = this.parseBody(req);
            const rawTenant = this.resolveTenantId(req, body);

            let tenantId = rawTenant;
            if (!UUID_REGEX.test(rawTenant)) {
                if (!this.resolveTenantBySlug) {
                    this.sendError(res, 400, 'BAD_REQUEST', 'Invalid tenant id format');
                    return;
                }
                const foundId = await this.resolveTenantBySlug(rawTenant.toLowerCase());
                if (!foundId) {
                    this.sendError(res, 404, 'TENANT_NOT_FOUND', 'La barbería no existe.');
                    return;
                }
                tenantId = foundId;
            }

            const input: LoginUserInput = {
                tenantId,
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


    private handleError(res: Response, error: unknown): void {
    if (
        error instanceof RequestValidationError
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

    if (error instanceof TenantNotActiveError) {
        this.sendError(res, 403, 'TENANT_NOT_ACTIVE', error.message);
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