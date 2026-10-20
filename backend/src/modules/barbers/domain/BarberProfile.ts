import { BarberValidationError } from "./BarberErrors";

export interface BarberProfileProps {
    readonly id: string;
    readonly tenantId: string;
    readonly userId: string;
    readonly bio: string | null;
    readonly specialties: readonly string[];
    readonly commissionRate: number;
    readonly isActive: boolean;
}

export class BarberProfile {
    public static readonly MIN_COMMISSION_RATE = 0;
    public static readonly MAX_COMMISSION_RATE = 100;

    public readonly id: string;
    public readonly tenantId: string;
    public readonly userId: string;
    public readonly bio: string | null;
    public readonly specialties: readonly string[];
    public readonly commissionRate: number;
    public readonly isActive: boolean;

    public constructor(props: BarberProfileProps) {
    if (props.id.trim() === "") {
        throw new BarberValidationError("BarberProfile.id es requerido");
    }
    if (props.tenantId.trim() === "") {
        throw new BarberValidationError("BarberProfile.tenantId es requerido");
    }
    if (props.userId.trim() === "") {
        throw new BarberValidationError("BarberProfile.userId es requerido");
    }
    if (!Number.isFinite(props.commissionRate) ||
        props.commissionRate < BarberProfile.MIN_COMMISSION_RATE ||
        props.commissionRate > BarberProfile.MAX_COMMISSION_RATE
    ) {
        throw new BarberValidationError("commissionRate debe estar entre 0.00 y 100.00");
    }

    this.id = props.id;
    this.tenantId = props.tenantId;
    this.userId = props.userId;
    this.bio = props.bio;
    this.specialties = [...props.specialties];
    this.commissionRate = props.commissionRate;
    this.isActive = props.isActive;
    }
}