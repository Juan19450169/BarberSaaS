import { compare, hash } from 'bcryptjs';
import { type IPasswordHasher, PasswordHashingError } from '../application/ports/IPasswordHasher';

const BCRYPT_MAX_INPUT_BYTES = 72;
const MIN_SALT_ROUNDS = 10;
const MAX_SALT_ROUNDS = 15;

export class BcryptPasswordHasher implements IPasswordHasher {
    private readonly saltRounds: number;

    constructor(saltRounds: number =12){
        if(
            !Number.isInteger(saltRounds) ||
            saltRounds < MIN_SALT_ROUNDS ||
            saltRounds > MAX_SALT_ROUNDS
        ) {
            throw new PasswordHashingError(
                `saltRounds must be integer between ${MIN_SALT_ROUNDS} and ${MAX_SALT_ROUNDS}`,
            );
        }
        this.saltRounds = saltRounds;
    }

    async hash(plainText: string): Promise<string> {
        this.assertValidPlainText(plainText);

        try {
            return await hash(plainText, this.saltRounds);
        } catch (error: unknown) {
            throw new PasswordHashingError('Failed to hash password', error);
        }
    }

    async compare(plainText: string, hashedText: string): Promise<boolean> {
        if(plainText === '' || hashedText === ''){
            return false;
        }
        //Bcrypt ignore bytes >72: se rechaza en lugar de comparar un valor truncado.
        if (Buffer.byteLength(plainText, 'utf8') > BCRYPT_MAX_INPUT_BYTES) {
            return false;
        }

        try {
            return await compare(plainText, hashedText);
        } catch (error: unknown) {
            throw new PasswordHashingError('Failed to compare password', error);
        }
    }

    private assertValidPlainText(plainText: string): void {
        if(plainText === ''){
            throw new PasswordHashingError('Password must not be empty');
        }

        if(Buffer.byteLength(plainText, 'utf8') > BCRYPT_MAX_INPUT_BYTES) {
            throw new PasswordHashingError(
                `Password must not exceed ${BCRYPT_MAX_INPUT_BYTES} bytes`,
            );
        }
    }
}