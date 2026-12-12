import { randomUUID } from "node:crypto";
import type { TransactionContext } from "../../../../shared/database/TransactionContext";
import type { IUserRepository } from "../../domain/IUserRepository";
import { User, InvalidUserError, type UserRole } from '../../domain/User';
import type { IPasswordHasher } from "../ports/IPasswordHasher";

export interface RegisterUserInput {
    readonly tenantId: string;
    readonly email: string;
    readonly password: string;
    readonly fullName: string;
    readonly role: UserRole | 'SUPERADMIN';
}

export interface RegisterUserOutput {
    readonly userId: string;
    readonly tenantId: string;
    readonly email: string;
    readonly fullName: string;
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

export class InvalidUserRoleError extends Error {
    constructor(role: string){
        super(`Role "${role}" cannot be assigned through user registration`);
        this.name = 'InvalidUserRoleError';
    }
}

const MIN_PASSWORD_LENGTH = 8;

export class RegisterUserUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly passwordHasher: IPasswordHasher,
        private readonly generateId: () => string = randomUUID,
    ) {}

    async execute(
        input: RegisterUserInput,
        ctx?: TransactionContext
        ): Promise<RegisterUserOutput> {
        const { role } = input;

        if (role === 'SUPERADMIN'){
            throw new InvalidUserRoleError(role);
        }
        const fullName = input.fullName.trim();
        if(fullName === '') {
            throw new InvalidUserError('Full name is required');
        }
        if (input.password.length < MIN_PASSWORD_LENGTH){
            throw new WeakPasswordError(MIN_PASSWORD_LENGTH);
        }
        const existingUser = await this.userRepository.findByEmail(
            input.email,
            input.tenantId,
            ctx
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
            fullName,
            role,
            status: 'ACTIVE',
        });

        await this.userRepository.save(user, ctx);

        return{
            userId: user.id,
            tenantId: user.tenantId,
            email: user.email,
            fullName,
            role: user.role
        }
    }
}