export { EmployeesPage } from '@/features/employees/EmployeesPage';
export { EmployeeForm } from '@/features/employees/EmployeeForm';
export { ScheduleEditor } from '@/features/employees/ScheduleEditor';
export {
  employeesApi,
  useGetEmployeesQuery,
  useGetMyEmployeeQuery,
  useGetEmployeeByIdQuery,
  useCreateEmployeeMutation,
  useGetBarbersQuery,
  useUpdateBarberSchedulesMutation,
} from '@/features/employees/employeesApi';
export { ROLE_LABELS, getCreatableRoles } from '@/features/employees/employees.types';
export type {
  Employee,
  EmployeeBarberProfile,
  BarberProfile,
  BarberScheduleItem,
  StaffRole,
  CreateEmployeeDto,
  CreateEmployeeBarberDto,
  UpdateBarberSchedulesDto,
} from '@/features/employees/employees.types';