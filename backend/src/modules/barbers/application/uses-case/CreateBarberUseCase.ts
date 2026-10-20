import { hash } from "bcryptjs";
import { randomUUID } from "node:crypto";
import { BarberProfile } from "../../domain/BarberProfile";
import { BarberValidationError } from "../../domain/BarberErrors";
import type { BarberWithDetails, IBarberRepository } from "../../domain/IBarberRepository";

export interface CreateBarberInput {
    readonly tenantId: string;
    readonly email: string;
    readonly password: string;
    readonly bio: string | null;
    readonly specialties: readonly string[];
    readonly commissionRate: number;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const SALT_ROUNDS = 10;

export class CreateBarberUseCase {
  public constructor(private readonly barberRepository: IBarberRepository) {}

  public async execute(input: CreateBarberInput): Promise<BarberWithDetails> {
    const tenantId = input.tenantId.trim();
    if (tenantId === "") {
      throw new BarberValidationError("tenantId es requerido");
    }

    const email = input.email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      throw new BarberValidationError("email inválido");
    }

    if (input.password.length < MIN_PASSWORD_LENGTH) {
      throw new BarberValidationError(
        `password debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`,
      );
    }

    const specialties = input.specialties
      .map((item) => item.trim())
      .filter((item) => item !== "");

    const profile = new BarberProfile({
      id: randomUUID(),
      tenantId,
      userId: randomUUID(),
      bio: input.bio,
      specialties,
      commissionRate: input.commissionRate,
      isActive: true,
    });

    const passwordHash = await hash(input.password, SALT_ROUNDS);

    return this.barberRepository.createBarber({
      profile,
      email,
      passwordHash,
    });
  }
}