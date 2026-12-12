import { randomUUID } from "node:crypto";
import { BarberProfile } from "../../domain/BarberProfile";
import { BarberValidationError } from "../../domain/BarberErrors";
import type { IBarberRepository } from "../../domain/IBarberRepository";
import type { TransactionContext } from '../../../../shared/database/TransactionContext';

export interface CreateBarberInput {
    readonly tenantId: string;
    readonly userId: string;
    readonly bio: string | null;
    readonly specialties: readonly string[];
    readonly commissionRate: number;
}
export class CreateBarberUseCase {
  public constructor(private readonly barberRepository: IBarberRepository) {}

  public async execute(input: CreateBarberInput, ctx?: TransactionContext): Promise<BarberProfile> {
    const tenantId = input.tenantId.trim();
    if (tenantId === "") {
      throw new BarberValidationError("tenantId es requerido");
    }

    const userId = input.userId.trim();
    if(userId === ''){
      throw new BarberValidationError('UserId es requerido');
    }

    const specialties = input.specialties
      .map((item) => item.trim())
      .filter((item) => item !== "");

    const profile = new BarberProfile({
      id: randomUUID(),
      tenantId,
      userId,
      bio: input.bio,
      specialties,
      commissionRate: input.commissionRate,
      isActive: true,
    });

    return this.barberRepository.createBarber({
      profile
    }, ctx);
  }
}