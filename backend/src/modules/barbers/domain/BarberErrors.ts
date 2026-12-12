export abstract class BarberDomainError extends Error {
    public abstract readonly code: string;

    protected constructor(message: string){
        super(message);
        this.name = new.target.name;
    }
}

export class BarberValidationError extends BarberDomainError {
    public readonly code = "BARBER_VALIDATION_ERROR";

    public constructor(message: string) {
        super(message)
    }
}

export class BarberNotFoundError extends BarberDomainError {
    public readonly code = "BARBER_NOT_FOUND";

    public constructor(barberId: string) {
        super(`Barbero ${barberId} no encontrado en el tenant`);
    }
}

export class BarberProfileAlreadyExistsError extends BarberDomainError {
    public readonly code = "BARBER_PROFILE_ALREADY_EXISTS";

    public constructor(userId: string) {
        super(`El email ${userId} ya tiene un perfil de barbero`);
    }
}