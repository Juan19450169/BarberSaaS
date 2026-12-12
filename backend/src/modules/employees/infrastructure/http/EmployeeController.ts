import type { Request, Response } from 'express';
import type { CreateEmployeeBarberInput } from '../../application/use-cases/CreateEmployeeUseCase';
import type { CreateEmployeeUseCase } from '../../application/use-cases/CreateEmployeeUseCase';
import type { GetEmployeeByIdUseCase } from '../../application/use-cases/GetEmployeeByIdUseCase';
import type { ListEmployeesUseCase } from '../../application/use-cases/ListEmployeesUseCase';
import type { EmployeeActor } from '../../application/EmployeeActor';
import { EmployeeError } from '../../domain/EmployeeErrors';
import { isStaffRole, type StaffRole } from '../../domain/EmployeeRolPolicy';
import {
  InvalidUserError,
  InvalidUserRoleError,
  UserAlreadyExistsError,
  UserRepositoryError,
  WeakPasswordError
} from '../../../auth';
import {
  BarberDomainError,
  BarberNotFoundError,
  BarberProfileAlreadyExistsError,
  BarberValidationError,
} from '../../../barbers';
import { isManageableStatus, type ManageableStatus } from '../../domain/EmployeeStatus';
import type { UpdateEmployeeStatusUseCase } from '../../application/use-cases/UpdateEmployeeStatusUseCase';
import { UserNotFoundError } from '../../../auth/domain/UserStatusErrors';

type ParseResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly message: string };

interface CreateEmployeeBody {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
  readonly role: StaffRole;
  readonly barber: CreateEmployeeBarberInput | null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const fail = (message: string): { ok: false; message: string } => ({ ok: false, message });

const parseBarber = (raw: unknown): ParseResult<CreateEmployeeBarberInput | null> => {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }
  if (!isRecord(raw)) {
    return fail('barber must be an object');
  }

  const { bio, specialties, commissionRate } = raw;

  if (bio !== undefined && bio !== null && typeof bio !== 'string') {
    return fail('barber.bio must be a string');
  }

  if (
    specialties !== undefined &&
    (!Array.isArray(specialties) || !specialties.every((item): item is string => typeof item === 'string'))
  ) {
    return fail('barber.specialties must be an array of strings');
  }

  if (
    commissionRate !== undefined &&
    (typeof commissionRate !== 'number' ||
      !Number.isFinite(commissionRate) ||
      commissionRate < 0 ||
      commissionRate > 100)
  ) {
    return fail('barber.commissionRate must be a number between 0 and 100');
  }

  return {
    ok: true,
    value: {
      bio: typeof bio === 'string' ? bio.trim() : null,
      specialties: Array.isArray(specialties) ? (specialties as string[]).map((s) => s.trim()) : [],
      commissionRate: typeof commissionRate === 'number' ? commissionRate : 0,
    },
  };
};

const parseCreateBody = (body: unknown): ParseResult<CreateEmployeeBody> => {
  if (!isRecord(body)) {
    return fail('Request body must be a JSON object');
  }

  const { email, password, fullName, role, barber } = body;

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return fail('email must be a valid email address');
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return fail(`password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
  }
  if (typeof fullName !== 'string' || fullName.trim().length === 0) {
    return fail('fullName is required');
  }
  if (typeof role !== 'string' || !isStaffRole(role)) {
    return fail('role must be one of OWNER, ADMIN, RECEPTIONIST, BARBER');
  }

  const barberResult = parseBarber(barber);
  if (!barberResult.ok) {
    return barberResult;
  }

  return {
    ok: true,
    value: {
      email: email.trim().toLowerCase(),
      password,
      fullName: fullName.trim(),
      role,
      barber: barberResult.value,
    },
  };
};

const parseUpdateStatusBody = (body: unknown): ParseResult<{ readonly status: ManageableStatus}> => {
  if (!isRecord(body)){
    return fail('Request body must be a JSON object');
  }

  const { status } = body;
  if(!isManageableStatus(status)){
    return fail("status must be 'ACTIVE' or 'INACTIVE' ");
  }
  return { ok: true, value: { status } };
};


interface HttpLikeError {
  readonly code: string;
  readonly message: string;
  readonly status: number;
}

const asHttpLikeError = (error: unknown): HttpLikeError | null => {
  if (!(error instanceof Error) || !('code' in error) || typeof error.code !== 'string') {
    return null;
  }
  const candidate: unknown =
    'httpStatus' in error ? error.httpStatus : 'statusCode' in error ? error.statusCode : undefined;
  if (typeof candidate !== 'number') {
    return null;
  }
  return { code: error.code, message: error.message, status: candidate };
};

export class EmployeeController {
  constructor(
    private readonly createEmployee: CreateEmployeeUseCase,
    private readonly listEmployees: ListEmployeesUseCase,
    private readonly getEmployeeById: GetEmployeeByIdUseCase,
    private readonly updateEmployeeStatus: UpdateEmployeeStatusUseCase
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const actor = this.resolveActor(req, res);
      if (actor === null) return;

      const parsed = parseCreateBody(req.body);
      if (!parsed.ok) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: parsed.message } });
        return;
      }

      const employee = await this.createEmployee.execute({ actor, ...parsed.value });
      res.status(201).json({ data: employee });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  list = async (req: Request, res: Response): Promise<void> => {
    try {
      const actor = this.resolveActor(req, res);
      if (actor === null) return;

      const employees = await this.listEmployees.execute({ tenantId: actor.tenantId });
      res.status(200).json({ data: employees });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const actor = this.resolveActor(req, res);
      if (actor === null) return;

      const employeeId = req.params['id'];
      if (typeof employeeId !== 'string' || employeeId.length === 0) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'id is required' } });
        return;
      }

      const employee = await this.getEmployeeById.execute({ actor, employeeId });
      res.status(200).json({ data: employee });
    } catch (error) {
      this.handleError(res, error);
    }
  };

  updateStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const actor = this.resolveActor(req, res);
      if(actor === null) return;

      const employeeId = req.params['id'];
      if(typeof employeeId !== 'string' || employeeId.length === 0){
        res.status(400).json({ error: {code: 'VALIDATION_ERROR', message: 'id is required'} } );
        return;
      }

      const parsed = parseUpdateStatusBody(req.body);
      if(!parsed.ok) {
        res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: parsed.message } } );
        return;
      }
      
      const employee = await this.updateEmployeeStatus.execute({
        actor,
        employeeId,
        status: parsed.value.status
      });
      res.status(200).json({ data: employee });
    } catch (error) {
      this.handleError(res, error);
    }
  }

  private resolveActor(req: Request, res: Response): EmployeeActor | null {
    const user = req.user;
    if (user === undefined) {
      res.status(401).json({ error: { code: 'TOKEN_MISSING', message: 'Authentication required' } });
      return null;
    }
    return { userId: user.userId, tenantId: user.tenantId, role: user.role };
  }

  private handleError(res: Response, error: unknown): void {
    if (error instanceof EmployeeError) {
      res.status(error.httpStatus).json({ error: { code: error.code, message: error.message } });
      return;
    }

    // Errores del módulo auth
    if (error instanceof UserAlreadyExistsError) {
      res.status(409).json({ error: { code: 'USER_ALREADY_EXISTS', message: error.message } });
      return;
    }
    if (error instanceof UserRepositoryError && error.code === 'EMAIL_ALREADY_EXISTS') {
      res.status(409).json({ error: { code: error.code, message: error.message } });
      return;
    }
    if (
      error instanceof InvalidUserError ||
      error instanceof WeakPasswordError ||
      error instanceof InvalidUserRoleError
    ) {
      res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: error.message } });
      return;
    }

    // Errores del módulo barbers
    if (error instanceof BarberProfileAlreadyExistsError) {
      res.status(409).json({ error: { code: error.code, message: error.message } });
      return;
    }
    if (error instanceof BarberNotFoundError) {
      res.status(404).json({ error: { code: error.code, message: error.message } });
      return;
    }
    if (error instanceof BarberValidationError || error instanceof BarberDomainError) {
      res.status(400).json({ error: { code: error.code, message: error.message } });
      return;
    }

    const httpLike = asHttpLikeError(error);
    if (httpLike !== null) {
      res.status(httpLike.status).json({ error: { code: httpLike.code, message: httpLike.message } });
      return;
    }

    console.error('[EmployeeController] Unexpected error', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}