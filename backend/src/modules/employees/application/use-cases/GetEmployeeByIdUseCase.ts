import { EmployeeNotFoundError, EmployeeRoleForbiddenError } from '../../domain/EmployeeErrors';
import { canReadAnyEmployee } from '../../domain/EmployeeRolPolicy'; 
import { buildEmployeeView, type EmployeeView } from '../../domain/EmployeeView';
import type { EmployeeActor } from '../EmployeeActor';
import { toBarberProfileView, toStaffUserData } from '../mappers/employeeMapper';
import type { IAuthPort } from '../ports/IAuthPort';
import type { IBarberPort } from '../ports/IBarberPort';

export const ME_ALIAS = 'me';

export interface GetEmployeeByIdInput {
    readonly actor: EmployeeActor;
    readonly employeeId: string;
}

export class GetEmployeeByIdUseCase {
    constructor(
    private readonly auth: IAuthPort,
    private readonly barbers: IBarberPort,
    ) {}

    async execute(input: GetEmployeeByIdInput): Promise<EmployeeView> {
    const { actor } = input;
    const targetId = input.employeeId === ME_ALIAS ? actor.userId : input.employeeId;

    if (targetId !== actor.userId && !canReadAnyEmployee(actor.role)) {
        throw new EmployeeRoleForbiddenError('Only OWNER or ADMIN can read other employees');
    }

    const record = await this.auth.findUserById(targetId, actor.tenantId);
    if (record === null) {
        throw new EmployeeNotFoundError(targetId);
    }

    const user = toStaffUserData(record);
    if (user === null) {
        throw new EmployeeNotFoundError(targetId);
    }

    if (user.role !== 'BARBER') {
        return buildEmployeeView(user, null);
    }

    const profile = await this.barbers.findByUserId(user.id, actor.tenantId);
    return buildEmployeeView(user, profile === null ? null : toBarberProfileView(profile));
    }
}