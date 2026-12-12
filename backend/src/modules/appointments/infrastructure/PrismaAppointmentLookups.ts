import type { PrismaClient } from '@prisma/client';
import type {
  BarberSnapshot,
  ClientSnapshot,
  IAppointmentLookups,
  ServiceSnapshot,
} from '../application/ports/AppointmentPorts';

export class PrismaAppointmentLookups implements IAppointmentLookups {
  constructor(private readonly prisma: PrismaClient) {}

  async findClient(clientId: string, tenantId: string): Promise<ClientSnapshot | null> {
    return this.prisma.user.findFirst({
      where: { id: clientId, tenantId, role: 'CUSTOMER', status: 'ACTIVE' },
      select: { id: true },
    });
  }

  async findBarber(barberProfileId: string, tenantId: string): Promise<BarberSnapshot | null> {
  const row = await this.prisma.barberProfile.findFirst({
    where: { id: barberProfileId, tenantId }, // Se recomienda filtrar directamente por tenantId
    select: { 
      id: true, 
      commissionRate: true, 
      isActive: true, 
      user: { select: { status: true } } 
    },
  });
  if (!row) return null;

  return {
    id: row.id,
    commissionRate: row.commissionRate.toNumber(),
    // Un barbero está verdaderamente activo si tanto el perfil como el usuario están activos
    isActive: row.isActive && row.user.status === 'ACTIVE',
  };
}

  async findService(serviceId: string, tenantId: string): Promise<ServiceSnapshot | null> {
    const row = await this.prisma.service.findFirst({
      where: { id: serviceId, tenantId },
      select: { id: true, durationMin: true, price: true, isActive: true },
    });
    if (!row) return null;

    return {
      id: row.id,
      durationMin: row.durationMin,
      price: row.price.toNumber(),
      isActive: row.isActive,
    };
  }
}