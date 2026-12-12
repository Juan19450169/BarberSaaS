export class ServiceValidationError extends Error {
    constructor (message: string){
        super(message);
        this.name = 'ServiceValidationError';
    }
}

export class ServiceNotFoundError extends Error {
    constructor(id: string) {
        super(`Service ${id} nit found`);
        this.name = 'ServiceNotFoundError';
    }
}