export class UserNotFoundError extends Error {
    readonly code = 'USER_NOT_FOUND';

    constructor(userId: string) {
        super(`User ${userId} not found`);
        this.name = 'UserNotFoundError',
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

export class UserInactiveError extends Error {
    readonly code ='USER_INACTIVE';

    constructor(readonly status: string){
        super('User account is not active');
        this.name = 'UserInactiveError';
        Object.setPrototypeOf(this, new.target.prototype);
    }
}