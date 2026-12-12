import { 
    EmployeeNotFoundError,
    EmployeeRoleForbiddenError,
    EmployeeSelfStatusChangeError
} from '../../domain/EmployeeErrors';
import { canManageStatus, isStaffRole, MANAGER_ROLES } from '../../domain/EmployeeRolPolicy';
import type { ManageableStatus } from '../../domain/EmployeeStatus';
import { buildEmployeeView, type EmployeeView } from '../../domain/EmployeeView';
import type { EmployeeActor } from '../EmployeeActor';
import { toBarberProfileView, toStaffUserData } from '../mappers/employeeMapper';
import type { IAuthPort } from '../ports/IAuthPort';
import type { IBarberPort } from '../ports/IBarberPort';
import type { IUnitOfWork } from '../ports/IUnitOfWork';
import { ME_ALIAS } from './GetEmployeeByIdUseCase';

export interface UpdateEmployeeStatusInput {
    readonly actor: EmployeeActor;
    readonly employeeId: string;
    readonly status: ManageableStatus;
}

export class UpdateEmployeeStatusUseCase {
    constructor(
        private readonly uow: IUnitOfWork,
        private readonly auth: IAuthPort,
        private readonly barbers: IBarberPort
    ){}

    async execute(input: UpdateEmployeeStatusInput): Promise<EmployeeView> {
        const { actor, employeeId, status } = input;
        const actorRole = actor.role;
        
        if(!isStaffRole(actorRole) || !MANAGER_ROLES.includes(actorRole)) {
            throw new EmployeeRoleForbiddenError('Only OWNER or ADMIN can change employee status');
        }

        if(employeeId === ME_ALIAS || employeeId === actor.userId) {
            throw new EmployeeSelfStatusChangeError();
        }

        return this.uow.run(async (ctx) =>{
            const record = await this.auth.findUserById(employeeId, actor.tenantId, ctx);
            const target = record === null ? null : toStaffUserData(record);
            if(target === null){
                throw new EmployeeNotFoundError(employeeId)
            }

            if(!canManageStatus(actorRole, target.role)) {
                throw new EmployeeRoleForbiddenError(
                    `Role ${actorRole} is not allowed tho change the status of role ${target.role}`
                );
            }

            const updatedRecord = await this.auth.updateUserStatus(
                { tenantId: actor.tenantId, userId: target.id, status },
                ctx,
            );
            const updated = toStaffUserData(updatedRecord);
            if(updated === null){
                throw new Error(`AuthFacade returned non-staff role "${updatedRecord.role}" on status update`);
            }

            if(updated.role !== 'BARBER'){
                return buildEmployeeView(updated, null);
            }

            const profile = await this.barbers.setActiveByUserId(
                { tenantId: actor.tenantId, userId: updated.id, isActive: status === 'ACTIVE' },
                ctx
            )
            return buildEmployeeView(updated, profile === null ? null : toBarberProfileView(profile));

        })
    }
}