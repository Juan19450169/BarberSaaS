// src/features/clients/clients.types.ts
export type ClientStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
export type UpdatableClientStatus = 'ACTIVE' | 'INACTIVE';

export interface Client {
  id: string;
  tenantId: string;
  email: string;
  fullName: string | null;
  status: ClientStatus;
}

export interface ListClientsParams {
  search?: string;
  status?: ClientStatus;
}

export interface CreateClientDto {
  fullName: string;
  email: string;
  password?: string;
}

export interface UpdateClientStatusDto {
  id: string;
  status: UpdatableClientStatus;
}

export const getClientDisplayName = (client: Pick<Client, 'fullName' | 'email' | 'id'>): string =>
  client.fullName && client.fullName.trim().length > 0 ? client.fullName : client.email;