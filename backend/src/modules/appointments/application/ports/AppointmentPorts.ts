export type Clock = () => Date;

export interface ClientSnapshot {
  readonly id: string;
}

export interface BarberSnapshot {
  readonly id: string;
  readonly commissionRate: number;
  readonly isActive: boolean;
}

export interface ServiceSnapshot {
  readonly id: string;
  readonly durationMin: number;
  readonly price: number;
  readonly isActive: boolean;
}

/** Lecturas de otros agregados (User, BarberProfile, Service), siempre aisladas por tenant. */
export interface IAppointmentLookups {
  findClient(clientId: string, tenantId: string): Promise<ClientSnapshot | null>;
  findBarber(barberProfileId: string, tenantId: string): Promise<BarberSnapshot | null>;
  findService(serviceId: string, tenantId: string): Promise<ServiceSnapshot | null>;
}