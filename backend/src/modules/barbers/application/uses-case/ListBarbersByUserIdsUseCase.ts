import type { BarberProfile } from "../../domain/BarberProfile";
import { BarberValidationError } from "../../domain/BarberErrors";
import type { IBarberRepository } from "../../domain/IBarberRepository";
import type { TransactionContext } from '../../../../shared/database/TransactionContext';

export interface ListBarbersByUserIdsInput {
    readonly userIds: readonly string[];
    readonly tenantId: string;
}

export class ListBarbersByUserIdsUseCase{
    public constructor(private readonly barberRepository: IBarberRepository){}

    public async execute(
        input: ListBarbersByUserIdsInput,
        ctx?: TransactionContext
    ): Promise<BarberProfile[]>{
        const tenantId = input.tenantId.trim();
        if(tenantId === ""){
            throw new BarberValidationError('tenantId es requerido')
        }

        const userIds = [
            ...new Set(input.userIds.map((item) => item.trim()).filter((item)=> item !==""))
        ];
        if(userIds.length === 0){
            return[];
        }

        return this.barberRepository.listByUserIds(userIds, tenantId, ctx);
    }
}