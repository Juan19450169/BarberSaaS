import { randomBytes } from "node:crypto";
import type { AuthFacade } from "../../../auth";
import { type ClientDto, ClientValidationError } from "../ClientDto";

export interface CreateClientInput {
    readonly tenantId: string;
    readonly fullName: string;
    readonly email: string;
    readonly password?: string | undefined;
}

const FULL_NAME_MAX_LENGTH = 150;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_BYTES = 72;

function generateRandomPassword(): string{
    return randomBytes(18).toString('base64url');
}

export class CreateClientUseCase {
    constructor(
        private readonly authFacade: AuthFacade,
        private readonly generatePassword: () => string = generateRandomPassword
    ) {}

    async execute(input: CreateClientInput): Promise<ClientDto> {
        const fullName = input.fullName.trim();
        const email = input.email.trim();

        if(fullName === ''){
            throw new ClientValidationError('El nombre completo es Obligatorio');
        }

        if(fullName.length > FULL_NAME_MAX_LENGTH){
            throw new ClientValidationError(
                `El nombre completo no puede exceder ${FULL_NAME_MAX_LENGTH} caracteres`
            );
        }

        if(email === '') {
            throw new ClientValidationError('El correo es obligatorio');
        }

        const password = this.resolvePassword(input.password);

        const created = await this.authFacade.createUser({
            tenantId: input.tenantId,
            fullName,
            email,
            password,
            role: 'CUSTOMER'
        });

        return{
            id: created.userId,
            tenantId: created.tenantId,
            email: created.email,
            fullName: created.fullName,
            status: 'ACTIVE'
        };
    }

    private resolvePassword(password: string | undefined): string {
        if(password === undefined || password === '') {
            return this.generatePassword();
        }

        if(password.length < PASSWORD_MIN_LENGTH) {
            throw new ClientValidationError(
                `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`
            )
        }

        if(Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES){
            throw new ClientValidationError(
                `La contraseña no puede exceder ${PASSWORD_MAX_BYTES} bytes`
            )
        }

        return password;
    }
}