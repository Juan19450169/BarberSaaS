import type { IUserRepository } from "../../domain/IUserRepository";
import type { IPasswordHasher } from "../ports/IPasswordHasher";
import type { ITokenManager } from "../ports/ITokenManager";

export interface LoginUserInput {
    readonly tenantId: string;
    readonly email: string;
    readonly password: string;
}

export interface LoginUserOutput {
    readonly accessToken: string;
}

export interface ITenantStatusChecker {
    isTenantActive(tenantId: string): Promise<boolean>;
}

export class InvalidCredentialsError extends Error {
    constructor() {
        super('Invalid credentials');
        this.name = 'InvalidCredentialsError';
    }
}

export class UserNotActiveError extends Error {
    constructor(){
        super('User accounts is not active');
        this.name = 'UserNotActiveError';
    }
}

export class TenantNotActiveError extends Error {
    constructor() {
        super('La barbería se encuentra inactiva o suspendida.');
        this.name = 'TenantNotActiveError';
    }
}

export class LoginUserUseCase {
    private dummyHash: Promise<string> | null = null;

    constructor(
        private readonly userRepository: IUserRepository,
        private readonly passwordHasher: IPasswordHasher,
        private readonly tokenManager: ITokenManager,
        private readonly tenantStatusChecker?: ITenantStatusChecker,
    ) {}

    async execute(input: LoginUserInput): Promise<LoginUserOutput> {
        if (input.email.trim() === '' || input.password === '') {
            throw new InvalidCredentialsError();
        }

        const user = await this.userRepository.findByEmail(
            input.email,
            input.tenantId,
        );

        // Se compara contra un hash falso si el usuario no existe para igualar
        // tiempos de respuesta y evitar enumeración de usuarios.
        const hashToCompare = 
            user !== null ? user.passwordHash : await this.getDummyHash();
        const isPasswordValid = await this.passwordHasher.compare(
            input.password,
            hashToCompare,
        );

        if (user === null || !isPasswordValid || user.tenantId !== input.tenantId) {
            throw new InvalidCredentialsError();
        }

        if (user.status !== 'ACTIVE' || !user.isActive()) {
            throw new UserNotActiveError();
        }

        if (this.tenantStatusChecker !== undefined) {
            const active = await this.tenantStatusChecker.isTenantActive(input.tenantId);
            if (!active) {
                throw new TenantNotActiveError();
            }
        }

        const accessToken = this.tokenManager.generateToken({
            userId: user.id,
            tenantId: user.tenantId,
            role: user.role,
        });

        return { accessToken };
    }

    private getDummyHash(): Promise<string> {
        if (this.dummyHash === null) {
            this.dummyHash = this.passwordHasher.hash('timing-equalization-placeholder');
        }
        return this.dummyHash;
    }
}