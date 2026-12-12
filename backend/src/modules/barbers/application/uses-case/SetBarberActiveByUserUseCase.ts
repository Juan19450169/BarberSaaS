import type { BarberProfile } from '../../domain/BarberProfile';
import type { TransactionContext } from '../../../../shared/database/TransactionContext';
import type { IBarberRepository } from '../../domain/IBarberRepository';

export interface SetBarberActiveByUserInput {
    readonly tenantId: string;
    readonly userId: string;
    readonly isActive: boolean;
}

export class SetBarberActiveByUserUseCase {
    constructor(private readonly barberRepository: IBarberRepository){}

    execute(input: SetBarberActiveByUserInput, ctx?: TransactionContext): Promise<BarberProfile | null> {
        return this.barberRepository.setActiveByUserId(input.userId, input.tenantId, input.isActive, ctx);
    }
}