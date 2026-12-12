import { buildEmployeeView, type EmployeeView } from '../../domain/EmployeeView';
import { toBarberProfileView, toStaffUserData } from '../mappers/employeeMapper';
import type { IAuthPort } from '../ports/IAuthPort';
import type { IBarberPort } from '../ports/IBarberPort';

export interface ListEmployeesInput {
    readonly tenantId: string;
}

export class ListEmployeesUseCase {
    constructor(
    private readonly auth: IAuthPort,
    private readonly barbers: IBarberPort,
    ) {}

    async execute(input: ListEmployeesInput): Promise<EmployeeView[]> {
    const records = await this.auth.listUsersByTenant(input.tenantId);

    const staff = records.flatMap((record) => {
        const user = toStaffUserData(record);
        return user === null ? [] : [user];
    });

    const barberUserIds = staff.filter((user) => user.role === 'BARBER').map((user) => user.id);

    const profiles =
        barberUserIds.length > 0 ? await this.barbers.listByUserIds(barberUserIds, input.tenantId) : [];

    const profileByUserId = new Map(profiles.map((profile) => [profile.userId, profile] as const));

    return staff.map((user) => {
        const profile = profileByUserId.get(user.id);
        return buildEmployeeView(user, profile === undefined ? null : toBarberProfileView(profile));
    });
    }
}