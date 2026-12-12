import { EmployeeNotABarberError, EmployeeRoleForbiddenError } from '../../domain/EmployeeErrors';
import { canCreateRole, isStaffRole, type StaffRole } from '../../domain/EmployeeRolPolicy'; 
import { buildEmployeeView, type EmployeeView } from '../../domain/EmployeeView';
import type { EmployeeActor } from '../EmployeeActor';
import { toBarberProfileView, toStaffUserData } from '../mappers/employeeMapper';
import type { IAuthPort } from '../ports/IAuthPort';
import type { IBarberPort } from '../ports/IBarberPort';
import type { IUnitOfWork } from '../ports/IUnitOfWork';

export interface CreateEmployeeBarberInput {
    readonly bio: string | null;
    readonly specialties: readonly string[];
    readonly commissionRate: number;
}

export interface CreateEmployeeInput {
    readonly actor: EmployeeActor;
    readonly email: string;
    readonly password: string;
    readonly fullName: string;
    readonly role: StaffRole;
    readonly barber: CreateEmployeeBarberInput | null;
}

const DEFAULT_BARBER_DATA: CreateEmployeeBarberInput = {
    bio: null,
    specialties: [],
    commissionRate: 0,
};

export class CreateEmployeeUseCase {
    constructor(
    private readonly uow: IUnitOfWork,
    private readonly auth: IAuthPort,
    private readonly barbers: IBarberPort,
    ) {}

    async execute(input: CreateEmployeeInput): Promise<EmployeeView> {
    const { actor } = input;

    if (!isStaffRole(actor.role) || !canCreateRole(actor.role, input.role)) {
        throw new EmployeeRoleForbiddenError(
        `Role ${actor.role} is not allowed to create employees with role ${input.role}`,
        );
    }

    if (input.role !== 'BARBER' && input.barber !== null) {
        throw new EmployeeNotABarberError(input.role);
    }

    const barberData = input.role === 'BARBER' ? (input.barber ?? DEFAULT_BARBER_DATA) : null;

    return this.uow.run(async (ctx) => {
        const userRecord = await this.auth.createUser(
        {
            tenantId: actor.tenantId,
            email: input.email,
            password: input.password,
            fullName: input.fullName,
            role: input.role,
        },
        ctx,
        );

        const user = toStaffUserData(userRecord);
        if (user === null) {
        // Fuerza rollback: AuthFacade devolvió un rol fuera del staff.
        throw new Error(`AuthFacade returned non-staff role "${userRecord.role}" for a staff creation`);
        }

        if (barberData === null) {
        return buildEmployeeView(user, null);
        }

        const profile = await this.barbers.createProfile(
        {
            tenantId: actor.tenantId,
            userId: user.id,
            bio: barberData.bio,
            specialties: barberData.specialties,
            commissionRate: barberData.commissionRate,
        },
        ctx,
        );

        return buildEmployeeView(user, toBarberProfileView(profile));
    });
    }
}