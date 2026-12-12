export class PasswordHashingError extends Error {
    constructor(message: string, public readonly cause?: unknown) {
        super(message);
        this.name = 'PasswordHashingError';
    }
}

export interface IPasswordHasher {
    hash(plainText: string): Promise<string>;
    compare(plainText: string, hashedText: string): Promise<boolean>;
}