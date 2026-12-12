export const TENANT_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED'] as const;
export type TenantStatus = (typeof TENANT_STATUSES)[number];

export const isTenantStatus = (value: unknown): value is TenantStatus =>
    typeof value === 'string' && (TENANT_STATUSES as readonly string[]).includes(value);

export interface TenantProps {
    readonly id: string;
    readonly name: string;
    readonly slug: string;
    readonly status: string;
    readonly createdAt: Date;
    readonly updatedAt: Date;
}

export type TenantRestoreProps = Omit<TenantProps, 'status'> & {
    readonly status?: string | undefined;
}

export class Tenant {
    private static readonly SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

    private constructor(private readonly props: TenantProps){}

    static create(input: { id: string; name: string; slug: string }): Tenant {
        const name= input.name.trim();
        const slug = input.slug.trim().toLowerCase();

        if(name.length < 2 || name.length > 100) {
            throw new InvalidTenantError('name must be between 2 an 100 characters');
        }
        if(slug.length <3 || slug.length > 50 || !Tenant.SLUG_REGEX.test(slug)){
            throw new InvalidTenantError(
                'slug must be 3-50 chars, lowercase alphanumeric and hyphens only'
            );
        }

        const now = new Date();
        return new Tenant({ 
            id: input.id, 
            name, 
            slug, 
            status: 'ACTIVE',
            createdAt: now, 
            updatedAt: now 
        });
    }

    static restore(props: TenantRestoreProps): Tenant {
    return new Tenant({ ...props, status: props.status ?? 'ACTIVE' });
    }

    get id(): string {
    return this.props.id;
    }
    get name(): string {
    return this.props.name;
    }
    get slug(): string {
    return this.props.slug;
    }
    get status(): string {
    return this.props.status;
    }
    get createdAt(): Date {
    return this.props.createdAt;
    }
    get updatedAt(): Date {
    return this.props.updatedAt;
    }

    toJSON(): TenantProps {
    return { ...this.props };
    }
}

export class InvalidTenantError extends Error {
    constructor(message: string){
        super(message);
        this.name = 'InvalidTenantError';
    }
}

export class TenantAlreadyExistsError extends Error {
    constructor(slug: string){
        super(`Tenant with slug "${slug}" already exist`);
        this.name = 'TenantAlreadyExistsError';
    }
}

export class TenantNotFoundError extends Error {
    constructor(id: string){
        super(`Tenant "${id}" not found`);
        this.name = 'TenantNotFoundError';
    }
}
