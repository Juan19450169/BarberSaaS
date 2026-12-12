import type { ISuperAdminRepository } from "../../domain/ISuperAdminRepository";
import type { IPasswordHasher } from "../ports/IPasswordHasher";
import type { ITokenManager } from "../ports/ITokenManager";

export interface LoginSuperAdminInput {
    readonly email: string;
    readonly password: string;
}

export interface LoginSuperAdminOutput {
    readonly token: string;
    readonly superAdmin: {
        readonly id: string;
        readonly name: string;
        readonly email: string;
    };
}

export class InvalidSuperAdminCredentialsError extends Error {
    constructor(){
        super('Invalid credential');
        this.name = 'InvalidSuperAdminCredentialsError';
    }
}

export class LoginSuperAdminUseCase {
    private dummyHash: Promise<string> | null = null;

    constructor(
        private readonly superAdminRepository: ISuperAdminRepository,
        private readonly passwordHasher: IPasswordHasher,
        private readonly tokenManager: ITokenManager
    ){}

    async execute(input: LoginSuperAdminInput): Promise<LoginSuperAdminOutput>{
        if(input.email.trim() === '' || input.password === '') {
            throw new InvalidSuperAdminCredentialsError
        }

        const superAdmin = await this.superAdminRepository.findByEmail(input.email);

        const hashToCompare =
        superAdmin !== null ? superAdmin.passwordHash : await this.getDummyHash();
        const isPasswordValid = await this.passwordHasher.compare(input.password, hashToCompare);

        if(superAdmin === null || !isPasswordValid) {
            throw new InvalidSuperAdminCredentialsError();
        }

        const token = this.tokenManager.generateSuperAdminToken({
            sub: superAdmin.id,
            role: 'SUPERADMIN',
            type: 'SUPERADMIN_GLOBAL'
        });

        return {
            token,
            superAdmin: {
                id: superAdmin.id,
                name: superAdmin.name,
                email: superAdmin.email
            },
        };
    }

    private getDummyHash(): Promise<string> {
        if(this.dummyHash === null){
            this.dummyHash = this.passwordHasher.hash('timing-equalization-placeholder');
        }
        return this.dummyHash;
    }
}