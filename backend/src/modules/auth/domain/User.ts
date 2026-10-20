export const USER_ROLES = ["SUPERADMIN",'OWNER', 'ADMIN', 'BARBER', 'RECEPTIONIST', "CUSTOMER"] as const ;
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
    readonly role: UserRole;
    readonly status: UserStatus;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class User {
    private constructor(private readonly props: UserProps){}

    static create(props: UserProps): User {
        const email = props.email.trim().toLowerCase();

        if (props.id.trim() === ''){
            throw new InvalidUserError('User id is required');
        }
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
        if (!USER_ROLES.includes(props.role)) {
            throw new InvalidUserError(`Invalid status: ${props.status}`);
        }
        if (!USER_STATUSES.includes(props.status)){
            throw new InvalidUserError(`Invalid status: ${props.status}`);
        }

        return new User({ ...props, email});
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