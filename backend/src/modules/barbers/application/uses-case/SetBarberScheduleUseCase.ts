import { randomUUID } from "node:crypto";
import {  BarberNotFoundError, BarberValidationError } from "../../domain/BarberErrors";
import type { IBarberRepository } from "../../domain/IBarberRepository";
import { Schedule } from "../../domain/Schedule";
import type { TransactionContext } from '../../../../shared/database/TransactionContext';

export interface ScheduleItemInput {
    readonly dayOfWeek: number;
    readonly startTime: string;
    readonly endTime: string;
    readonly isWorking: boolean;
}

export interface SetBarberScheduleInput {
    readonly tenantId: string;
    readonly barberProfileId: string;
    readonly schedules: readonly ScheduleItemInput[];
}

export class SetBarberScheduleUseCase {
    public constructor(private readonly barberRepository: IBarberRepository) {}

    public async execute(input: SetBarberScheduleInput, ctx?: TransactionContext): Promise<readonly Schedule[]> {
    const tenantId = input.tenantId.trim();
    const barberProfileId = input.barberProfileId.trim();
    if (tenantId === "" || barberProfileId === "") {
        throw new BarberValidationError("tenantId y barberProfileId son requeridos");
    }
    if (input.schedules.length === 0 || input.schedules.length > 7) {
        throw new BarberValidationError("schedules debe contener entre 1 y 7 elementos");
    }

    const schedules: Schedule[] = input.schedules.map(
        (item) =>
        new Schedule({
            id: randomUUID(),
            barberProfileId,
            dayOfWeek: item.dayOfWeek,
            startTime: item.startTime,
            endTime: item.endTime,
            isWorking: item.isWorking,
        }),
    );

    const days = new Set<number>();
    for (const schedule of schedules) {
        if (days.has(schedule.dayOfWeek)) {
        throw new BarberValidationError(`dayOfWeek duplicado: ${schedule.dayOfWeek}`);
        }
        days.add(schedule.dayOfWeek);
    }

    const barber = await this.barberRepository.findById(tenantId, barberProfileId, ctx);
    if (barber === null) {
        throw new BarberNotFoundError(barberProfileId);
    }

    return this.barberRepository.setSchedules(tenantId, barberProfileId, schedules, ctx);
    }
}