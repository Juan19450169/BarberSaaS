import type { BarberProfile } from "./BarberProfile";
import type { Schedule } from "./Schedule";

export interface CreateBarberDTO {
    readonly profile: BarberProfile;
    readonly email: string;
    readonly passwordHash: string;
}

export interface BarberWithDetails {
    readonly profile: BarberProfile;
    readonly email: string;
    readonly schedule: readonly Schedule[];
}

export interface IBarberRepository {
    //Crea User (BARBER) + BarberProfile en una sola transaccion atomica
    createBarber(dto: CreateBarberDTO): Promise<BarberWithDetails>;
    //Remplax¿za la parrilla semanal del barbero, filtrando por tenantId
    setSchedules(
        tenantId: string,
        barberProfileId: string,
        schedules: readonly Schedule[],
    ): Promise <readonly Schedule[]>;
    listByTenant(tenantId: string): Promise<readonly BarberWithDetails[]>;
    findById(tenantId: string, barberProfileId: string): Promise<BarberWithDetails | null>;
}