import { randomUUID } from "node:crypto";
import type { IUserRepository } from "../../domain/IUserRepository";
import { User, type UserRole } from '../../domain/User';
import type { IPasswordHasher } from "../ports/IPasswordHasher";

export interface RegisterUserInput {
    readonly tenantId: string;
    readonly email: string;
    readonly password: string;
    readonly role: UserRole;
}

export interface RegisterUserOutput {
    readonly userId: string;
    readonly tenantId: string;
    readonly email: string;
    readonly role: UserRole;
}

export class UserAlreadyExistsError extends Error {
    constructor(email: string){
        super(`A user with email "${email}" already exist in this tenant`);
        this.name = 'UserAlreadyExistsError';
    }
}

export class WeakPasswordError extends Error {
    constructor(minLength: number) {
        super(`Password must be at least ${minLength} characters long`);
        this.name = 'WeakPasswordError';
    }
}

const MIN_PASSWORD_LENGTH = 8;

export class RegisterUserUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly passwordHasher: IPasswordHasher,
        private readonly generateId: () => string = randomUUID,
    ) {}

    async execute(input: RegisterUserInput): Promise<RegisterUserOutput> {
        if (input.password.length < MIN_PASSWORD_LENGTH){
            throw new WeakPasswordError(MIN_PASSWORD_LENGTH);
        }
        const existingUser = await this.userRepository.findByEmail(
            input.email,
            input.tenantId,
        );
        if(existingUser !== null) {
            throw new UserAlreadyExistsError(input.email);
        }

        const passwordHash = await this.passwordHasher.hash(input.password);

        const user = User.create({
            id: this.generateId(),
            tenantId: input.tenantId,
            email: input.email,
            passwordHash,
            role: input.role,
            status: 'ACTIVE',
        });

        await this.userRepository.save(user);

        return{
            userId: user.id,
            tenantId: user.tenantId,
            email: user.email,
            role: user.role
        }
    }
}