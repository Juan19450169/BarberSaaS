import type { Request, Response } from 'express';
import {
    InvalidUserError,
    PasswordHashingError,
    UserAlreadyExistsError,
    UserRepositoryError,
    WeakPasswordError,
} from '../../../auth';
    import {
    CLIENT_STATUSES,
    ClientNotFoundError,
    type ClientStatus,
    ClientValidationError,
} from '../../application/ClientDto';
    import type { CreateClientUseCase } from '../../application/use-cases/CreateClientUseCase';
    import type { ListClientsUseCase } from '../../application/use-cases/ListClientsUseCase';
    import type {
    UpdatableClientStatus,
    UpdateClientStatusUseCase,
} from '../../application/use-cases/UpdateClientStatusUseCase';

const EMAIL_ALREADY_EXISTS_MESSAGE =
'Ya existe un cliente registrado cin ese correro en esta barberia';

export class ClientController {
    constructor(
        private readonly listClientsUseCase: ListClientsUseCase,
        private readonly createClientUseCase: CreateClientUseCase,
        private readonly updateClientStatusUseCase: UpdateClientStatusUseCase 
    ){}

    list = async (req: Request, res: Response): Promise<void> => {
        try {
            const tenantId = this.requireTenantId(req);

            const clients= await this.listClientsUseCase.execute({
                tenantId,
                search: this.readOptionalQueryString(req.query['search'], 'search'),
                status: this.readOptionalStatus(req.query['status'])
            });

            res.status(200).json(clients);
        } catch (error: unknown) {
            this.handleError(res, error);
        }
    };

    create = async (req: Request, res: Response): Promise<void> => {
        try {
            const tenantId = this.requireTenantId(req);
            const body = this.parseBody(req);

            const client = await this.createClientUseCase.execute({
                tenantId,
                fullName: this.readRequiredString(body, 'fullName'),
                email: this.readRequiredString(body, 'email'),
                password: this.readOptionalPassword(body)
            });

            res.status(201).json(client);
        } catch (error: unknown) {
            this.handleError(res, error);
        }
    };

    updateStatus = async (req: Request, res: Response): Promise<void> => {
        try {
            const tenantId = this.requireTenantId(req);
            const body = this.parseBody(req);

            const client = await this.updateClientStatusUseCase.execute({
                tenantId,
                clientId: this.readClientId(req),
                status: this.readUpdatableStatus(body)
            });

            res.status(200).json(client);
        } catch (error: unknown) {
            this.handleError(res, error)
        }
    }

    private requireTenantId(req: Request): string {
    const tenantId = req.user?.tenantId;

    if (tenantId === undefined || tenantId === '') {
        throw new ClientValidationError('Contexto de tenant no disponible');
        }

        return tenantId;
    }

    private parseBody(req: Request): Record<string, unknown> {
        const body: unknown = req.body;

        if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new ClientValidationError('El cuerpo de la petición debe ser un objeto JSON');
        }

        return body as Record<string, unknown>;
    }

    private readClientId(req: Request): string {
        const id = req.params['id'];

        if (typeof id !== 'string' || id.trim() === '') {
        throw new ClientValidationError('El id del cliente es obligatorio');
        }

        return id;
    }

    private readRequiredString(body: Record<string, unknown>, field: string): string {
        const value = body[field];

        if (typeof value !== 'string' || value.trim() === '') {
        throw new ClientValidationError(`El campo "${field}" es obligatorio`);
        }

        return value;
    }

    private readOptionalPassword(body: Record<string, unknown>): string | undefined {
        const value = body['password'];

        if (value === undefined || value === null) {
        return undefined;
        }
        if (typeof value !== 'string') {
        throw new ClientValidationError('El campo "password" debe ser texto');
        }

        return value;
    }

    private readOptionalQueryString(value: unknown, field: string): string | undefined {
        if (value === undefined) {
        return undefined;
        }
        if (typeof value !== 'string') {
        throw new ClientValidationError(`El parámetro "${field}" debe ser texto`);
        }

        return value;
    }

    private readOptionalStatus(value: unknown): ClientStatus | undefined {
        const raw = this.readOptionalQueryString(value, 'status');

        if (raw === undefined || raw === '') {
        return undefined;
        }

        const status = CLIENT_STATUSES.find((candidate) => candidate === raw);
        if (status === undefined) {
        throw new ClientValidationError(
            `El parámetro "status" debe ser uno de: ${CLIENT_STATUSES.join(', ')}`,
        );
        }

        return status;
    }

    private readUpdatableStatus(body: Record<string, unknown>): UpdatableClientStatus {
        const status = body['status'];

        if (status !== 'ACTIVE' && status !== 'INACTIVE') {
        throw new ClientValidationError('El campo "status" debe ser ACTIVE o INACTIVE');
        }

        return status;
    }

    private handleError(res: Response, error: unknown): void {
        if (
        error instanceof ClientValidationError ||
        error instanceof WeakPasswordError ||
        error instanceof InvalidUserError ||
        error instanceof PasswordHashingError
        ) {
        this.sendError(res, 400, 'INVALID_REQUEST', error.message);
        return;
        }

        if (
        error instanceof UserAlreadyExistsError ||
        (error instanceof UserRepositoryError && error.code === 'EMAIL_ALREADY_EXISTS')
        ) {
        this.sendError(res, 409, 'EMAIL_ALREADY_EXISTS', EMAIL_ALREADY_EXISTS_MESSAGE);
        return;
        }

        if (error instanceof ClientNotFoundError) {
        this.sendError(res, 404, 'CLIENT_NOT_FOUND', error.message);
        return;
        }

        console.error('[ClientController] Unhandled error:', error);
        this.sendError(res, 500, 'INTERNAL_SERVER_ERROR', 'Error interno del servidor');
    }

    private sendError(res: Response, status: number, code: string, message: string): void {
        res.status(status).json({ error: { code, message } });
    }
    }