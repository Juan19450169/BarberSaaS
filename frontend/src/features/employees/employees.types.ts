

export type StaffRole = 'OWNER' | 'ADMIN' | 'BARBER' | 'RECEPTIONIST';
export type EmployeeStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
export type ManageableEmployeeStatus = 'ACTIVE' | 'INACTIVE';

export const ROLE_LABELS: Record<StaffRole, string > = {
    OWNER: 'Propietario',
    ADMIN: 'Administrador',
    BARBER: 'Barbero',
    RECEPTIONIST: 'Recepscionista'
};

export interface ApiSuccess<T> {
  data: T;
}

export interface EmployeeBarberProfile {
  id: string; // barberProfileId (usar este ID para PUT /barbers/:id/schedules)
  bio: string | null;
  specialties: string[];
  commissionRate: number;
  isActive: boolean;
}

export interface Employee {
  id: string; // userId
  tenantId: string;
  email: string;
  fullName: string | null;
  role: StaffRole;
  status: EmployeeStatus;
  barberProfile: EmployeeBarberProfile | null;
}

export interface CreateEmployeeBarberDto {
  bio?: string | null;
  specialties?: string[];
  commissionRate?: number;
}

export interface CreateEmployeeDto {
  email: string;
  password: string;
  fullName: string;
  role: StaffRole;
  barber: CreateEmployeeBarberDto | null;
}

export interface BarberScheduleItem {
  id?: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isWorking: boolean;
}

export interface BarberProfile {
  id: string;
  tenantId: string;
  userId: string;
  fullName?: string;
  bio: string | null;
  specialties: string[];
  commissionRate: number;
  isActive: boolean;
  schedules: BarberScheduleItem[];
}

export interface UpdateBarberSchedulesDto {
  schedules: BarberScheduleItem[];
}

export interface UpdateBarberSchedulesArg {
  barberProfileId: string;
  body: UpdateBarberSchedulesDto;
}

export function getCreatableRoles(role: string | undefined): StaffRole[] {
  if (role === 'OWNER') {
    return ['ADMIN', 'RECEPTIONIST', 'BARBER'];
  }
  if (role === 'ADMIN') {
    return ['RECEPTIONIST', 'BARBER'];
  }
  return [];
}

export interface UpdateEmployeeStatusDto {
  status: ManageableEmployeeStatus;
}

export interface UpdateEmployeeStatusArg {
  employeeId: string;
  body: UpdateEmployeeStatusDto;
}
