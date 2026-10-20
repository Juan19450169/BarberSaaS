import type { Request, Response } from "express";
import type { CreateBarberUseCase } from "../application/uses-case/CreateBarberUseCase";
import type { ListBarbersByTenantUseCase } from "../application/uses-case/ListBarberByTenantUseCase";
import type { 
    SetBarberScheduleUseCase,
    ScheduleItemInput } from '../application/uses-case/SetBarberScheduleUseCase';
import {
  BarberDomainError,
  BarberEmailAlreadyExistsError,
  BarberNotFoundError,
  BarberValidationError,
} from "../domain/BarberErrors";
import type { BarberWithDetails } from "../domain/IBarberRepository";
import type { Schedule } from "../domain/Schedule";


interface AuthUser {
  userId: string;
  tenantId: string;
  role: string;
}

type AuthenticatedRequest = Request & { user?: AuthUser };

interface ScheduleResponse {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isWorking: boolean;
}

interface BarberResponse {
  id: string;
  tenantId: string;
  userId: string;
  email: string;
  bio: string | null;
  specialties: string[];
  commissionRate: number;
  isActive: boolean;
  schedules: ScheduleResponse[];
}

export class BarberController {
  public constructor(
    private readonly createBarberUseCase: CreateBarberUseCase,
    private readonly listBarbersUseCase: ListBarbersByTenantUseCase,
    private readonly setScheduleUseCase: SetBarberScheduleUseCase,
  ) {}

  public createBarber = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = this.requireUser((req as AuthenticatedRequest).user);
      const body = (req.body ?? {}) as Record<string, unknown>;

      const result = await this.createBarberUseCase.execute({
        tenantId: user.tenantId,
        email: String(body["email"] ?? ""),
        password: String(body["password"] ?? ""),
        bio: this.optionalString(body["bio"]),
        specialties: this.parseSpecialties(body["specialties"]),
        commissionRate: parseFloat(String(body["commissionRate"])),
      });

      res.status(201).json({ data: this.toResponse(result) });
    } catch (error: unknown) {
      this.handleError(res, error);
    }
  };

  public listBarbers = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = this.requireUser((req as AuthenticatedRequest).user);
      const result = await this.listBarbersUseCase.execute({ tenantId: user.tenantId });
      res.status(200).json({ data: result.map((item) => this.toResponse(item)) });
    } catch (error: unknown) {
      this.handleError(res, error);
    }
  };

  public setSchedules = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = this.requireUser((req as AuthenticatedRequest).user);
      const barberProfileId = req.params["id"];
      if (typeof barberProfileId !== "string" || barberProfileId.trim() === "") {
        throw new BarberValidationError("id de barbero inválido");
      }
      const body = (req.body ?? {}) as Record<string, unknown>;

      const result = await this.setScheduleUseCase.execute({
        tenantId: user.tenantId,
        barberProfileId,
        schedules: this.parseSchedules(body["schedules"]),
      });

      res.status(200).json({ data: result.map((item) => this.toScheduleResponse(item)) });
    } catch (error: unknown) {
      this.handleError(res, error);
    }
  };

  private parseSchedules(raw: unknown): ScheduleItemInput[] {
    if (!Array.isArray(raw)) {
      throw new BarberValidationError("schedules debe ser un arreglo");
    }
    return raw.map((item: unknown): ScheduleItemInput => {
      if (typeof item !== "object" || item === null) {
        throw new BarberValidationError("cada elemento de schedules debe ser un objeto");
      }
      const record = item as Record<string, unknown>;
      return {
        dayOfWeek: parseInt(String(record["dayOfWeek"]), 10),
        startTime: String(record["startTime"] ?? ""),
        endTime: String(record["endTime"] ?? ""),
        isWorking: record["isWorking"] === true || record["isWorking"] === "true",
      };
    });
  }

  private parseSpecialties(raw: unknown): string[] {
    if (raw === undefined || raw === null) {
      return [];
    }
    if (!Array.isArray(raw)) {
      throw new BarberValidationError("specialties debe ser un arreglo de strings");
    }
    return raw.map((item: unknown) => String(item));
  }

  private optionalString(value: unknown): string | null {
    return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
  }

  private requireUser(user: AuthUser | undefined): AuthUser {
    if (user === undefined) {
      throw new BarberValidationError("Usuario autenticado requerido");
    }
    return user;
  }

  private toScheduleResponse(schedule: Schedule): ScheduleResponse {
    return {
      id: schedule.id,
      dayOfWeek: schedule.dayOfWeek,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      isWorking: schedule.isWorking,
    };
  }

  private toResponse(details: BarberWithDetails): BarberResponse {
    return {
      id: details.profile.id,
      tenantId: details.profile.tenantId,
      userId: details.profile.userId,
      email: details.email,
      bio: details.profile.bio,
      specialties: [...details.profile.specialties],
      commissionRate: details.profile.commissionRate,
      isActive: details.profile.isActive,
      schedules: details.schedule.map((item) => this.toScheduleResponse(item)),
    };
  }

  private handleError(res: Response, error: unknown): void {
    if (error instanceof BarberValidationError) {
      res.status(400).json({ error: { code: error.code, message: error.message } });
      return;
    }
    if (error instanceof BarberNotFoundError) {
      res.status(404).json({ error: { code: error.code, message: error.message } });
      return;
    }
    if (error instanceof BarberEmailAlreadyExistsError) {
      res.status(409).json({ error: { code: error.code, message: error.message } });
      return;
    }
    if (error instanceof BarberDomainError) {
      res.status(400).json({ error: { code: error.code, message: error.message } });
      return;
    }
    console.error("[BarberController] Error no controlado:", error);
    res
      .status(500)
      .json({ error: { code: "INTERNAL_ERROR", message: "Error interno del servidor" } });
  }
}