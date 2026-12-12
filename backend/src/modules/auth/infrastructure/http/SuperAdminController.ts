import { createHash, timingSafeEqual } from "node:crypto";
import type { Request, Response } from 'express';
import {
    InvalidSuperAdminCredentialsError,
    type LoginSuperAdminInput,
    type LoginSuperAdminUseCase
} from '../../application/uses-case/LoginSuperAdminUseCase'
import {
    type RegisterSuperAdminInput,
    type RegisterSuperAdminUseCase,
    SuperAdminAlreadyExistsError
} from '../../application/uses-case/RegisterSuperAdminUseCase';
import { WeakPasswordError } from "../../application/uses-case/RegisterUserUseCase";
import { InvalidSuperAdminError } from "../../domain/SuperAdmin";
import { SuperAdminRepositoryError } from "../PrismaSuperAdminRepository";

const REGISTRATION_KEY_HEADER = 'x-superadmin-key';
const BCRYPT_MAX_INPUT_BYTES = 72;

class RequesValidationError extends Error {
    constructor(message: string){
        super(message);
        this.name = 'RequestValidationError';
    }
}

export class SuperAdminController {
    constructor( 
        private readonly registerSuperAdminUseCase: RegisterSuperAdminUseCase,
        private readonly loginSuperAdminUseCase: LoginSuperAdminUseCase,
        private readonly registrationKey: string | undefined,
    ){}

    register = async (req: Request, res: Response): Promise<void> => {
        try {
            // Endpoint de bootstrap: protegido con SUPERADMIN_REGISTRATION_KEY para evitar alta pública de SUPERADMIN.
            if(!this.isAuthorized(req)) {
                this.sendError(res, 403, 'FORBIDDEN', 'SuperAdmin registration is not allowed');
                return;
            }

            const body = this.parseBody(req);

            const input: RegisterSuperAdminInput = {
                name: this.readString(body, 'name'),
                email: this.readString(body, 'email'),
                password: this.readNewPassword(body),
            };

            const output = await this.registerSuperAdminUseCase.execute(input);

            res.status(201).json(output);
        } catch (error: unknown) {
            this.handleError(res, error);
        }
    };

    login = async (req: Request, res: Response): Promise<void> => {
        try {
            const body = this.parseBody(req);

            const input: LoginSuperAdminInput = {
                email: this.readEmail(body),
                password: this.readString(body, 'password')
            };

            const output = await this.loginSuperAdminUseCase.execute(input);

            res.status(200).json(output);
        } catch (error: unknown) {
            this.handleError(res, error);
        }
    };


    private isAuthorized(req: Request): boolean {
        const provided = req.header(REGISTRATION_KEY_HEADER);

        if(!this.registrationKey || !provided) {
            return false;
        }
        

        const providedDigest = createHash('sha256').update(provided).digest();
        const expectedDigest = createHash('sha256').update(this.registrationKey).digest();

        return timingSafeEqual(providedDigest, expectedDigest);
    }

    private parseBody(req: Request): Record<string, unknown> {
        const body: unknown = req.body;

        if(typeof body !== 'object' || body === null || Array.isArray(body)){
            throw new RequesValidationError('Request Body must be a JSON object');
        }

        return body as Record<string, unknown>;
    }

    private readString(body: Record<string, unknown>, field: string): string {
        const value = body[field];

        if(typeof value !== 'string' || value.trim() == ''){
            throw new RequesValidationError(`Field "${field}" must be a non-empty string`);
        }

        return value;
    }

    private readEmail(body: Record<string, unknown>): string{
        return this.readString(body, 'email').trim().toLowerCase();
    }



    private readNewPassword(body: Record<string, unknown>): string {
        const password = this.readString(body, 'password');

        if(Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_INPUT_BYTES){
            throw new RequesValidationError(`Field "password" must not exceed ${BCRYPT_MAX_INPUT_BYTES} bytes`,

            );
        }

        return password;
    }

    private handleError(res: Response, error: unknown): void {
        if(
            error instanceof RequesValidationError || 
            error instanceof WeakPasswordError ||
            error instanceof InvalidSuperAdminError
        ) {
            this.sendError(res, 400, 'BAD_REQUEST', error.message);
            return;
        }
        if (error instanceof InvalidSuperAdminCredentialsError){
            this.sendError(res, 401, 'INVALID_CREDENTIALS', error.message);
            return;
        }

        if(error instanceof SuperAdminAlreadyExistsError ||
            (error instanceof SuperAdminRepositoryError && error.code === 'EMAIL_ALREADY_EXISTS')
        ) {
            this.sendError(res, 409, 'SUPERADMIN_ALREADY_EXISTS', error.message);
            return;
        }

        console.error('[SuperAdminController] Unhandled error:', error);
        this.sendError(res, 500, 'INTERNAL_SERVER_ERROR', 'Internal server error');
    }

    private sendError(res: Response, status: number, code: string, message: string): void {
    res.status(status).json({ error: { code, message } });
    }
}