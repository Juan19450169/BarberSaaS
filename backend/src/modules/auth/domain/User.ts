export const USER_ROLES = ['OWNER', 'ADMIN', 'BARBER', 'RECEPTIONIST', "CUSTOMER"] as const ;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = [
    'ACTIVE',
    'INACTIVE',
    'SUSPENDED',
    'PENDING_VERIFICATION',
] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export class InvalidUserError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'InvalidUserError';
    }
}
export interface UserProps {
    readonly id: string;
    readonly tenantId: string;
    readonly email: string;
    readonly passwordHash: string;
    readonly fullName: string | null;
    readonly role: UserRole;
    readonly status: UserStatus;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class User {
    private constructor(private readonly props: UserProps){}

    static create(props: UserProps): User {
        const email = props.email.trim().toLowerCase();
        const fullName = props.fullName === null ? null: props.fullName.trim();
        const status = props.status.trim().toUpperCase() as UserStatus;
        const role = props.role.trim().toUpperCase() as UserRole;

        if (props.id.trim() === ''){
            throw new InvalidUserError('User id is required');
        }
        if (props.tenantId.trim() === ''){
            throw new InvalidUserError('Tenant id is required');
        }
        if (!EMAIL_REGEX.test(email)) {
            throw new InvalidUserError(`Invalid email: ${props.email}`);
        }
        if (props.passwordHash.trim() === '') {
            throw new InvalidUserError('Password hash is required');
        }
        if(fullName === '') {
            throw new InvalidUserError('full name must not be empty')
        } 
        if (!USER_ROLES.includes(role)) {
            throw new InvalidUserError(`Invalid user: ${props.role}`);
        }
        if (!USER_STATUSES.includes(status)){
            throw new InvalidUserError(`Invalid status: ${props.status}`);
        }

        return new User({ ...props, email, fullName, role, status});
    }

    get id(): string {
        return this.props.id;
    }

    get tenantId(): string {
        return this.props.tenantId;
    }

    get email(): string {
        return this.props.email;
    }

    get passwordHash(): string {
        return this.props.passwordHash;
    }

    get fullName(): string | null {
        return this.props.fullName;
    }

    get role(): UserRole {
        return this.props.role;
    }

    get status(): UserStatus {
        return this.props.status;
    }

    isActive(): boolean {
        return this.props.status === 'ACTIVE';
    }

    withPasswordHash(passwordHash: string): User {
        return User.create({ ...this.props, passwordHash });
    }

    withFullName(fullName: string): User {
        return User.create({ ...this.props, fullName});
    }

    withStatus(status: UserStatus): User {
        return User.create({ ...this.props, status });
    }

    withRole(role:UserRole): User {
        return User.create({ ...this.props, role });
    }

    toPrimitives(): UserProps {
        return { ...this.props };
    }
}