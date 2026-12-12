export abstract class EmployeeError extends Error {
    abstract readonly code: string;
    abstract readonly httpStatus: number;

    protected constructor(message: string) {
        super(message);
        this.name = new.target.name;
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

export class EmployeeNotFoundError extends EmployeeError {
    readonly code = 'EMPLOYEE_NOT_FOUND';
    readonly httpStatus = 404;

    constructor(employeeId: string) {
        super(`Empoyee ${employeeId} not found.`)
    }
}

export class EmployeeRoleForbiddenError extends EmployeeError {
    readonly code = 'EMPLOYE_ROLE_FORBIDDEN';
    readonly httpStatus = 403;

    constructor(message: string){
        super(message)
    }
}

export class EmployeeNotABarberError extends EmployeeError {
    readonly code = 'EMPLOYEE_NOT_A_BARBER';
    readonly httpStatus = 422

    constructor(role: string){
        super(`Barber profile data is only allowed for role BARBER (received role ${role}.)`);
    }
}

export class EmployeeSelfStatusChangeError extends EmployeeError {
    readonly code = 'EMPLOYEE_SELF_STATUS_CHANGE_FORBIDDEN';
    readonly httpStatus = 409;

    constructor(){
        super('You cannot change your own status')
    }
}