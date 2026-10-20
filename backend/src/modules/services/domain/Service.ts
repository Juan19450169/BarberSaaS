export interface ServiceProps {
    id:             string;
    tenantId:       string;
    name:           string;
    description:    string | null;
    durationMin:    number;
    price:          number;
    isActive:       boolean;
    createdAt:      Date;
    updatedAt:      Date;
}

export class Service {
    private constructor(private readonly props: ServiceProps){}

    static create(props: ServiceProps): Service {
        return new Service({ ...props });
    }

    get id(): string { return this.props.id; }
    get tenantId(): string { return this.props.tenantId; }
    get name(): string { return this.props.name; }
    get description(): string | null { return this.props.description; }
    get durationMin(): number { return this.props.durationMin; }
    get price(): number { return this.props.price; }
    get isActive(): boolean { return this.props.isActive; }
    get createdAt(): Date { return this.props.createdAt; }
    get updatedAt(): Date { return this.props.updatedAt; }

    toJSON(): ServiceProps {
    return { ...this.props };
    }
}