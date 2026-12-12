import { PrismaClient } from "@prisma/client";
import { PrismaBarberRepository } from "../infrastructure/PrismaBarberRepository";
import type { BarberProfile } from "../domain/BarberProfile";
import type { TransactionContext } from '../../../shared/database/TransactionContext';
import { 
    CreateBarberUseCase,
    type CreateBarberInput,
} from './uses-case/CreateBarberUseCase';
import { FindBarberByUserIdUseCase } from "./uses-case/FindBarberByUserIdUseCase";
import { ListBarbersByUserIdsUseCase } from "./uses-case/ListBarbersByUserIdsUseCase";
import { SetBarberActiveByUserUseCase } from "./uses-case/SetBarberActiveByUserUseCase";

export type CreateBarberProfileInput = CreateBarberInput;

export interface BarberProfileDTO {
    readonly id: string;
    readonly tenantId: string;
    readonly userId: string;
    readonly bio: string | null;
    readonly specialties: string[];
    readonly commissionRate: number;
    readonly isActive: boolean;
}

const toDTO = (profile: BarberProfile): BarberProfileDTO => ({
    id: profile.id,
    tenantId: profile.tenantId,
    userId: profile.userId,
    bio: profile.bio,
    specialties: [...profile.specialties],
    commissionRate: profile.commissionRate,
    isActive: profile.isActive
});

export class BarberFacade {
    public constructor(
        private readonly createBarberUseCase: CreateBarberUseCase,
        private readonly findByUserIdUseCase: FindBarberByUserIdUseCase,
        private readonly listByUserIdsUseCase: ListBarbersByUserIdsUseCase,
        private readonly setBarberActiveByUser: SetBarberActiveByUserUseCase
    ) {}

    public async createBarberProfile(
    input: CreateBarberProfileInput,
    ctx?: TransactionContext,
    ): Promise<BarberProfileDTO> {
    const profile = await this.createBarberUseCase.execute(input, ctx);
    return toDTO(profile);
    }

    public async findByUserId(
    userId: string,
    tenantId: string,
    ctx?: TransactionContext,
    ): Promise<BarberProfileDTO | null> {
    const profile = await this.findByUserIdUseCase.execute({ userId, tenantId }, ctx);
    return profile === null ? null : toDTO(profile);
    }

    public async listByUserIds(
    userIds: string[],
    tenantId: string,
    ctx?: TransactionContext,
    ): Promise<BarberProfileDTO[]> {
    const profiles = await this.listByUserIdsUseCase.execute({ userIds, tenantId }, ctx);
    return profiles.map(toDTO);
    }

    public async setActiveByUserId(
        userId: string,
        tenantId: string,
        isActive: boolean,
        ctx?: TransactionContext,
    ): Promise<BarberProfileDTO | null> {
        const barber = await this.setBarberActiveByUser.execute({ tenantId, userId, isActive }, ctx);
        return barber === null ? null : toDTO(barber);
    }
}

export function createBarberFacade(prisma: PrismaClient): BarberFacade {
    const repository = new PrismaBarberRepository(prisma);
    return new BarberFacade(
    new CreateBarberUseCase(repository),
    new FindBarberByUserIdUseCase(repository),
    new ListBarbersByUserIdsUseCase(repository),
    new SetBarberActiveByUserUseCase(repository)
    );
}
