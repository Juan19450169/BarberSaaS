import type { NextFunction, Request, Response } from "express";
import { RegisterTenantUseCase } from "../../application/uses-case/RegisterTenantUseCase";
import { ListTenantsUseCase } from "../../application/uses-case/ListTenantUseCase";
import { GetTenantByIdUseCase } from "../../application/uses-case/GetTenantByIdUseCase";
import { UpdateTenantStatusUseCase } from "../../application/uses-case/UpdateTenantStatusUseCase";
import { 
    InvalidTenantError, 
    TENANT_STATUSES,
    TenantAlreadyExistsError,
    TenantNotFoundError,
    isTenantStatus
} from "../../domain/Tenant";

interface CreateTenantBody {
    tenantName?: unknown;
    slug?: unknown;
    ownerEmail?: unknown;
    ownerPassword?: unknown;
}

interface UpdateStatusBody {
    status?: unknown;
}

const isString = (value: unknown): value is string => typeof value === 'string';

const parseQueryInt = (value: unknown): number | undefined => {
    if(value === undefined) {
        return undefined;
    }

    if(!isString(value) || value.trim() === ''){
        return Number.NaN;
    }

    return Number(value);
};

export class SuperAdminTenantController {
    constructor(
        private readonly registerTenant: RegisterTenantUseCase,
        private readonly listTenants: ListTenantsUseCase,
        private readonly getTenantById: GetTenantByIdUseCase,
        private readonly updateTenantStatus: UpdateTenantStatusUseCase
    ){}

    create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const { tenantName, slug, ownerEmail, ownerPassword} = (req.body ??
        {}) as CreateTenantBody;

        if (
        !isString(tenantName) ||
        !isString(slug) ||
        !isString(ownerEmail) ||
        !isString(ownerPassword)
    ) {
        res.status(400).json({
            error: 'tenantName, slug, ownerEmail and ownerPassword are required strings',
        });
        return;
    }

    const result = await this.registerTenant.execute({
        tenantName,
        slug,
        ownerEmail,
        ownerPassword
    });
    res.status(201).json({ tenant: result.tenant.toJSON(), owner: result.owner});
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const result = await this.listTenants.execute({
                page: parseQueryInt(req.query['page']),
                limit: parseQueryInt(req.query['limit'])
            });
            res.status(200).json({
                data: result.items.map((tenant) => tenant.toJSON()),
                meta: {
                    total: result.total,
                    page: result.page,
                    limit: result.limit,
                    totalPages: result.totalPages
                },
            });
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    getById = async(req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const id = req.params['id'];

            if(!isString(id) || id.trim() === '') {
                res.status(400).json({ error: 'id is required' });
                return;
            }

            const tenant = await this.getTenantById.execute(id);
            res.status(200).json({ tenant: tenant.toJSON() });
        } catch (error) {
            this.handleError(error, res, next);
        }
    };

    updateStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const id = req.params['id'];
        const { status } = (req.body ?? {}) as UpdateStatusBody;

        if (!isString(id) || id.trim() === '') {
        res.status(400).json({ error: 'id is required' });
        return;
    }
        if (!isTenantStatus(status)) {
        res.status(400).json({
            error: `status must be one of: ${TENANT_STATUSES.join(', ')}`,
        });
        return;
    }

        const tenant = await this.updateTenantStatus.execute({ tenantId: id, status });
            res.status(200).json({ tenant: tenant.toJSON() });
    } catch (error) {
        this.handleError(error, res, next);
    }
};

    private handleError(error: unknown, res: Response, next: NextFunction): void {
        if(error instanceof InvalidTenantError){
            res.status(400).json({ error: error.message });
            return;
        }

        if(error instanceof TenantAlreadyExistsError){
            res.status(409).json({ error: error.message });
            return;
        }

        if (error instanceof TenantNotFoundError) {
            res.status(404).json({ error: error.message });
            return;
        }

        next(error);
    }
}