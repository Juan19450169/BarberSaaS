import { randomUUID } from "node:crypto";
import type { ISuperAdminRepository } from "../../domain/ISuperAdminRepository";
import { SuperAdmin } from "../../domain/SuperAdmin";
import type { IPasswordHasher } from "../ports/IPasswordHasher";
import { WeakPasswordError } from "./RegisterUserUseCase";

export interface RegisterSuperAdminInput {
    readonly name: string;
    readonly email: string;
    readonly password: string;
}

export interface RegisterSuperAdminOutput {
    readonly id: string;
    readonly name: string;
    readonly email: string;
}

export class SuperAdminAlreadyExistsError extends Error {
    constructor(email: string) {
        super(`A superAdmin with email "${email}" already exists`);
        this.name = 'SuperAdminAlreadyExistsError';
    }
}

const MIN_PASSWORD_LENGTH = 8;

export class RegisterSuperAdminUseCase {
    constructor(
        private readonly superAdminRepository: ISuperAdminRepository,
        private readonly passwordHasher: IPasswordHasher,
        private readonly generateId: () => string = randomUUID,
    ){}

    async execute(input: RegisterSuperAdminInput): Promise<RegisterSuperAdminOutput> {
        if(input.password.length < MIN_PASSWORD_LENGTH){
            throw new WeakPasswordError(MIN_PASSWORD_LENGTH);
        }

        const existing = await this.superAdminRepository.findByEmail(input.email);
        if(existing !== null) {
            throw new SuperAdminAlreadyExistsError(input.email);
        }

        const passwordHash = await this.passwordHasher.hash(input.password);

        const superAdmin = SuperAdmin.create({
            id: this.generateId(),
            name: input.name,
            email: input.email,
            passwordHash
        });

        await this.superAdminRepository.save(superAdmin);

        return {
            id: superAdmin.id,
            name: superAdmin.name,
            email: superAdmin.email
        }
    }
}