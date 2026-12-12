// src/modules/services/infrastructure/ServiceController.ts
import type { Request, Response } from 'express';
import { CreateServiceUseCase } from '../application/uses-cases/CreateServiceUseCase';
import { ListServicesByTenantUseCase } from '../application/uses-cases/ListServicesByTenantUseCase';
import { UpdateServiceUseCase } from '../application/uses-cases/UpdateServiceUseCase';
import { ServiceNotFoundError, ServiceValidationError } from '../domain/errors';

interface AuthenticatedUser {
    userId: string;
    tenantId: string;
    role: 'OWNER' | 'ADMIN' | string;
}

type AuthenticatedRequest = Request & { user?: AuthenticatedUser };

const ALLOWED_WRITE_ROLES: ReadonlyArray<string> = ['ADMIN', 'OWNER'];

export class ServiceController {
    constructor(
    private readonly createService: CreateServiceUseCase,
    private readonly listServicesByTenant: ListServicesByTenantUseCase,
    private readonly updateService: UpdateServiceUseCase,
    ) {}

    create = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const user = req.user;
        if (!user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
        }
        if (!ALLOWED_WRITE_ROLES.includes(user.role)) {
        res.status(403).json({ error: 'Forbidden: requires ADMIN or OWNER role' });
        return;
        }

        const body = req.body as {
        name:               string;
        description?:       string | null;
        durationMin:        number;
        price:              number;
        };

        // Normalizamos description a 'string | null' (si es string válido lo deja, si no pasa a null)
        const descriptionValue: string | null = 
        typeof body.description === 'string' && body.description.trim() !== '' 
            ? body.description 
            : null;

        const service = await this.createService.execute({
        tenantId: user.tenantId,
        name: body.name,
        description: descriptionValue,
        durationMin: Number(body.durationMin),
        price: Number(body.price),
        });

        res.status(201).json(service.toJSON());
    } catch (error) {
        this.handleError(error, res);
    }
    };

    list = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const user = req.user;
        if (!user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
        }

        const onlyActive = req.query.active === 'true';
        const services = await this.listServicesByTenant.execute({
        tenantId: user.tenantId,
        onlyActive,
        });

        res.status(200).json(services.map((s) => s.toJSON()));
    } catch (error) {
        this.handleError(error, res);
    }
    };

    update = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const user = req.user;
        if (!user) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
        }
        if (!ALLOWED_WRITE_ROLES.includes(user.role)) {
        res.status(403).json({ error: 'Forbidden: requires ADMIN or OWNER role' });
        return;
        }

        const body = req.body as {
        name?:                  string;
        description?:           string | null;
        durationMin?:           number;
        price?:                 number;
        isActive?:              boolean;
        };

        const service = await this.updateService.execute({
        id: String(req.params.id),
        tenantId: user.tenantId,
        ...body,
        });

        res.status(200).json(service.toJSON());
    } catch (error) {
        this.handleError(error, res);
    }
    };

    private handleError(error: unknown, res: Response): void {
    if (error instanceof ServiceValidationError) {
        res.status(400).json({ error: error.message });
        return;
    }
    if (error instanceof ServiceNotFoundError) {
        res.status(404).json({ error: error.message });
        return;
    }
    res.status(500).json({ error: 'Internal server error' });
    }
}