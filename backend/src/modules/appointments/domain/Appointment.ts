import { CANCELLED } from 'node:dns';
import {
    AppointmentAdvanceBookingError,
    AppointmentCancellationTimeError,
    InvalidAppointmentRequestError,
    InvalidAppointmentStatusTransitionError,
    InvalidCommissionRateError
} from './AppointmentErrors';
import type { TimeSlot } from './TimeSlot';

export const AppointmentStatus = {
    PENDING: 'PENDING',
    CONFIRMED: 'CONFIRMED',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED'
} as const;
export type AppointmentStatus = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export const MIN_BOOKING_ADVANCE_MINUTES = 30;
export const MIN_CANCELLATION_ADVANCE_MINUTES = 60;

const MS_PER_MINUTE = 60_000;

const ALLOWED_TRANSITIONS: Readonly<Record<AppointmentStatus, readonly AppointmentStatus[]>> = {
    PENDING: ['CONFIRMED', 'COMPLETED', 'CANCELLED'],
    CONFIRMED: ['COMPLETED', 'CANCELLED'],
    COMPLETED: [],
    CANCELLED: []
};

export interface AppointmentProps {
    readonly id: string;
    readonly tenantId: string;
    readonly clientId: string;
    readonly barberProfileId: string;
    readonly serviceId: string;
    readonly timeSlot: TimeSlot;
    readonly totalPrice: number;
    readonly status: AppointmentStatus;
    readonly notes: string | null;
    readonly createdAt: Date;
    readonly updatedAt: Date;
}

export class Appointment {
    readonly id: string;
    readonly tenantId: string;
    readonly clientId: string;
    readonly barberProfileId: string;
    readonly serviceId: string;
    readonly timeSlot: TimeSlot;
    readonly totalPrice: number;
    readonly notes: string | null;
    readonly createdAt: Date;
    readonly updatedAt: Date;

    private _status: AppointmentStatus;

    constructor(props: AppointmentProps) {
        if(!Number.isFinite(props.totalPrice) || props.totalPrice < 0){
            throw new InvalidAppointmentRequestError('totalPrice debe de ser un numero >= 0');
        }

        this.id = props.id;
        this.tenantId = props.tenantId;
        this.clientId = props.clientId;
        this.barberProfileId = props.barberProfileId;
        this.serviceId = props.serviceId;
        this.timeSlot = props.timeSlot;
        this.totalPrice = props.totalPrice;
        this.notes = props.notes;
        this.createdAt = props.createdAt;
        this.updatedAt = props.updatedAt;
        this._status = props.status;

    }

    get status(): AppointmentStatus {
        return this._status;
    }

    get scheduledAt(): Date{
        return this.timeSlot.startAt;
    }

    get endAt(): Date {
        return this.timeSlot.endAt;
    }

     /** RF-06: la cita debe agendarse con al menos 30 minutos de anticipación. */
    assertAdvanceBooking(now: Date): void {
    if (this.minutesUntilStart(now) < MIN_BOOKING_ADVANCE_MINUTES) {
        throw new AppointmentAdvanceBookingError(MIN_BOOKING_ADVANCE_MINUTES);
    }
    }

    confirm(): void {
    this.transitionTo(AppointmentStatus.CONFIRMED);
    }

  /** RF-08: cancelación con al menos 1 hora de anticipación. */
    cancel(now: Date): void {
    this.assertTransition(AppointmentStatus.CANCELLED);
    if (this.minutesUntilStart(now) < MIN_CANCELLATION_ADVANCE_MINUTES) {
        throw new AppointmentCancellationTimeError(MIN_CANCELLATION_ADVANCE_MINUTES);
    }
    this._status = AppointmentStatus.CANCELLED;
    }

    complete(): void {
    this.transitionTo(AppointmentStatus.COMPLETED);
    }

  /** Comisión = totalPrice * rate / 100, redondeada a centavos (aritmética en enteros). */
    calculateCommission(commissionRate: number): number {
    if (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 100) {
        throw new InvalidCommissionRateError(commissionRate);
    }
    const totalCents = Math.round(this.totalPrice * 100);
    return Math.round((totalCents * commissionRate) / 100) / 100;
    }

    private minutesUntilStart(now: Date): number {
    return (this.timeSlot.startAt.getTime() - now.getTime()) / MS_PER_MINUTE;
    }

    private assertTransition(target: AppointmentStatus): void {
    if (!ALLOWED_TRANSITIONS[this._status].includes(target)) {
        throw new InvalidAppointmentStatusTransitionError(this._status, target);
    }
    }

    private transitionTo(target: AppointmentStatus): void {
    this.assertTransition(target);
    this._status = target;
    }
}