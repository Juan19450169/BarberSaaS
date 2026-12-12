import type { BarberProfile } from "../../domain/BarberProfile";
import { BarberValidationError } from "../../domain/BarberErrors";
import type { IBarberRepository } from "../../domain/IBarberRepository";
import type { TransactionContext } from '../../../../shared/database/TransactionContext';

export interface FindBarberByUserIdInput{
    readonly userId: string;
    readonly tenantId: string;
}

export class FindBarberByUserIdUseCase {
    public constructor(
        private readonly barberRepository: IBarberRepository
    ){}

    public async execute(
        input: FindBarberByUserIdInput,
        ctx?: TransactionContext
    ): Promise<BarberProfile | null>{
        const userId = input.userId.trim();
        const tenantId = input.tenantId.trim();
        if(userId === "" || tenantId === "" ){
            throw new BarberValidationError('userId y tenantId son requeridos')
        }
        return this.barberRepository.findByUserId(userId, tenantId, ctx);
    }
}