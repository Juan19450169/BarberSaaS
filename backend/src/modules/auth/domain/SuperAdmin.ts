export class InvalidSuperAdminError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'InvalidSuperAdminError';
    }
}

export interface SuperAdminProps {
    readonly id: string;
    readonly email: string;
    readonly passwordHash: string;
    readonly name: string;
    readonly createdAt: Date;
    readonly updatedAt: Date; 
}

export type CreateSuperAdminProps = Omit<SuperAdminProps, 'createdAt' | 'updatedAt'> &
    Partial<Pick<SuperAdminProps, 'createdAt' | 'updatedAt'>>;

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    export class SuperAdmin {
        private constructor(private readonly props: SuperAdminProps){}

        static create(props: CreateSuperAdminProps): SuperAdmin {
            const email = props.email.trim().toLowerCase();
            const name = props.name.trim();
            const now = new Date();

            if (props.id.trim() === ''){
                throw new InvalidSuperAdminError('SuperAdmin id is required.');
            }

            if (name === ''){
                throw new InvalidSuperAdminError('SuperAdmin name is required.');
            }

            if (!EMAIL_REGEX.test(email)) {
                throw new InvalidSuperAdminError(`Invalid email: ${props.email}.`);
            }

            if (props.passwordHash.trim() === ''){
                throw new InvalidSuperAdminError('Password Hash is required.');
            }

            return new SuperAdmin({
                id: props.id,
                email,
                passwordHash: props.passwordHash, 
                name,
                createdAt: props.createdAt ?? now,
                updatedAt: props.updatedAt ?? now,
            });
        }

        get id(): string {
            return this.props.id;
        }

        get email(): string {
            return this.props.email;
        }

        get passwordHash(): string {
            return this.props.passwordHash;
        }

        get name(): string {
            return this.props.name;
        }

        get createdAt(): Date {
            return this.props.createdAt;
        }

        get updatedAt(): Date {
            return this.props.updatedAt;
        }

        toPrimitives(): SuperAdminProps {
            return { ...this.props};
        }

    }