
// src/modules/barbers/index.ts
export { BarberFacade, createBarberFacade } from "./application/BarberFacade";
export type { BarberProfileDTO, CreateBarberProfileInput } from "./application/BarberFacade";
import type { TransactionContext } from '../../shared/database/TransactionContext';
export {
  BarberDomainError,
  BarberNotFoundError,
  BarberProfileAlreadyExistsError,
  BarberValidationError,
} from "./domain/BarberErrors";
export { createBarberRouter } from "./infrastructure/barber.routes";
export type { BarberRouterDeps } from "./infrastructure/barber.routes";