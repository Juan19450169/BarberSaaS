import { InvalidTimeSlotError } from './AppointmentErrors';

const MS_PER_MINUTE = 60_000;

export class TimeSlot {
    private readonly _startAt: Date;
    private readonly _endAt: Date;

    constructor(startAt: Date, endAt: Date) {
        if(!(startAt instanceof Date) || Number.isNaN(startAt.getTime())){
            throw new InvalidTimeSlotError('startAt no es una fecha valida');
        }

        if(!(endAt instanceof Date) || Number.isNaN(endAt.getTime())) {
            throw new InvalidTimeSlotError('endAt no es una fecha valida');
        }

        if (startAt.getTime() >= endAt.getTime()) {
        throw new InvalidTimeSlotError('startAt debe ser estrictamente anterior a endAt');
        }

        this._startAt = new Date(startAt.getTime());
        this._endAt = new Date(endAt.getTime());
        Object.freeze(this);
    }

    //Factory Method para construir 
    // un TimeSlot a partir de la fecha de inicio y la duracion 
    // en minutos del servicio.

    static fromStartAndDuration(startAt: Date, durationMinutes: number): TimeSlot {
        if(typeof durationMinutes !== 'number' || durationMinutes <= 0) {
            throw new InvalidTimeSlotError('La duracion en minutos debe ser un numero mayor a 0');
        }
        const endAt = new Date(startAt.getTime() + durationMinutes *MS_PER_MINUTE);
        return new TimeSlot(startAt, endAt);
    }

    get startAt(): Date {
        return new Date(this._startAt.getTime());
    }

    get endAt(): Date {
        return new Date(this._endAt.getTime());
    }

    get durationMinutes(): number {
        return (this._endAt.getTime() - this._startAt.getTime()) / MS_PER_MINUTE;
    }

    /** Intervalos semiabiertos [start, end): dos franjas contiguas NO se solapan. */
    overlaps(other: TimeSlot): boolean {
        return (
            this._startAt.getTime() < other._endAt.getTime() &&
            other._startAt.getTime() < this._endAt.getTime()
        );
    }

    equals(other: TimeSlot): boolean {
        return (
            this._startAt.getTime() === other._startAt.getTime() &&
            this._endAt.getTime() === other._endAt.getTime()
        );
    }

}