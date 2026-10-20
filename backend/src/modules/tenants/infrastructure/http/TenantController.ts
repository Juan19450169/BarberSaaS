import { type NextFunction, type Request, type Response } from 'express';
import { RegisterTenantUseCase } from '../../application/uses-case/RegisterTenantUseCase';
import { GetTenantByIdUseCase } from '../../application/uses-case/GetTenantByIdUseCase';
import {
    InvalidTenantError,
    TenantAlreadyExistsError,
    TenantNotFoundError,
} from '../../domain/Tenant';


interface RegisterBody {
    tenantName?: unknown;
    slug?: unknown;
    ownerEmail?: unknown;
    ownerPassword?: unknown;
}

const isString = (value: unknown): value is string => typeof value === 'string';

export class TenantController {
    constructor(
        private readonly registerTenant: RegisterTenantUseCase,
        private readonly getTenantById: GetTenantByIdUseCase,
    ) {}

    register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { tenantName, slug, ownerEmail, ownerPassword } = (req.body ?? {}) as RegisterBody;

            if(
                !isString(tenantName) ||
                !isString(slug) ||
                !isString(ownerEmail) ||
                !isString(ownerPassword)
            ) {
                res.status(400).json({
                    error: 'tenantName, slug, ownerEmail and ownerPassword are required string',
                });
                return;
            }

            const result = await this.registerTenant.execute({
                tenantName,
                slug,
                ownerEmail,
                ownerPassword
            });

            res.status(201).json({ tenant: result.tenant.toJSON(), owner: result.owner });
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const tenantId = req.user?.tenantId;
        if (!tenantId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
        }

        const tenant = await this.getTenantById.execute(tenantId);
        res.status(200).json({ tenant: tenant.toJSON() });
    } catch (error) {
        this.handleError(error, res, next);
    }
  };

    private handleError(error: unknown, res: Response, next: NextFunction): void {
        if(error instanceof InvalidTenantError) {
            res.status(400).json({ error: error.message });
            return;
        }
        if(error instanceof TenantAlreadyExistsError) {
            res.status(409).json({ error: error.message });
            return;
        }
        if(error instanceof TenantNotFoundError) {
            res.status(404).json({ error: error.message });
            return;
        }
        next(error);
    }
}