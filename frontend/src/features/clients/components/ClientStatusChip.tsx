// src/features/clients/components/ClientStatusChip.tsx
import type { ReactElement } from 'react';
import Chip from '@mui/material/Chip';
import type { ChipProps } from '@mui/material/Chip';
import type { ClientStatus } from '@/features/clients/clients.types';

interface StatusConfig {
  label: string;
  color: ChipProps['color'];
}

const STATUS_CONFIG: Record<ClientStatus, StatusConfig> = {
  ACTIVE: { label: 'Activo', color: 'success' },
  INACTIVE: { label: 'Inactivo', color: 'default' },
  SUSPENDED: { label: 'Suspendido', color: 'error' },
  PENDING_VERIFICATION: { label: 'Pendiente', color: 'warning' },
};

interface ClientStatusChipProps {
  status: ClientStatus;
  size?: ChipProps['size'];
}

export function ClientStatusChip({ status, size = 'small' }: ClientStatusChipProps): ReactElement {
  const config = STATUS_CONFIG[status];
  return <Chip label={config.label} color={config.color} size={size} />;
}