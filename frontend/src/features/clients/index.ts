// src/features/clients/index.ts
export * from '@/features/clients/clients.types';
export {
  clientsApi,
  useGetClientsQuery,
  useCreateClientMutation,
  useUpdateClientStatusMutation,
} from '@/features/clients/clientsApi';
export { ClientsPage } from '@/features/clients/components/ClientsPage';
export { ClientFormDialog } from '@/features/clients/components/ClientFormDialog';
export { ClientStatusChip } from '@/features/clients/components/ClientStatusChip';
export { ClientAppointmentsDrawer } from '@/features/clients/components/ClientAppointmentsDrawer';