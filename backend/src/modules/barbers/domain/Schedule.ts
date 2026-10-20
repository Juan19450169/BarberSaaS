import { BarberValidationError } from "./BarberErrors";

export interface ScheduleProps {
    readonly id: string;
    readonly barberProfileId: string;
    readonly dayOfWeek: number;
    readonly startTime: string;
    readonly endTime: string;
    readonly isWorking: boolean;
}

const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export class Schedule {
    public readonly id: string;
    public readonly barberProfileId: string;
    public readonly dayOfWeek: number;
    public readonly startTime: string;
    public readonly endTime: string;
    public readonly isWorking: boolean;

    public constructor(props: ScheduleProps) {
        if(props.id.trim() === ""){
            throw new BarberValidationError("Schedule.id es requerido");
        }

        if(props.barberProfileId.trim() === "") {
            throw new BarberValidationError("Schedule.barberProfileId es requerido");
        }

        if (!Number.isInteger(props.dayOfWeek) || props.dayOfWeek < 0 || props.dayOfWeek > 6) {
            throw new BarberValidationError(
                "dayOfWeek debe de ser un entero entre 0 (domingo) y 6 (sabado)."
            );
        }

        if(!TIME_24H_REGEX.test(props.startTime)) {
            throw new BarberValidationError(
                `startTime invalido (${props.startTime}), formsto esperado HH:mm`
            );
        }

        if(!TIME_24H_REGEX.test(props.endTime)) {
            throw new BarberValidationError(
                `endTime invalido (${props.endTime}), formsto esperado HH:mm`
            );
        }

        if(props.isWorking && props.startTime >= props.endTime) {
            throw new BarberValidationError("startTime debe ser menor que endTime.");
        }

        this.id = props.id;
        this.barberProfileId = props.barberProfileId;
        this.dayOfWeek = props.dayOfWeek;
        this.startTime = props.startTime;
        this.endTime = props.endTime;
        this.isWorking = props.isWorking;
    }
}