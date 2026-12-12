// src/modules/auth/index.ts
export { PasswordHashingError } from './application/ports/IPasswordHasher';

export { createAuthRouter } from './infrastructure/http/auth.routes';
export { authMiddleware, createAuthMiddleware } from './infrastructure/http/authMiddleware';
export {
  requireSuperAdminMiddleware,
  createRequireSuperAdminMiddleware,
  type AuthenticatedSuperAdmin,
} from './infrastructure/http/requireSuperAdmin';

export { createAuthFacade } from './infrastructure/createAuthFacade';
export {
  AuthFacade,
  type CreateAuthUserInput,
  type CreateAuthUserOutput,
} from './application/AuthFacade';
export type { UserSummary } from './application/uses-case/ListUsersByTenantUseCase';
export type { TransactionContext } from '../../shared/database/TransactionContext';

export {
  InvalidUserRoleError,
  UserAlreadyExistsError,
  WeakPasswordError,
} from './application/uses-case/RegisterUserUseCase';
export { InvalidUserError, type UserRole, type UserStatus } from './domain/User';
export { UserRepositoryError } from './infrastructure/PrismaUserRepository';

export {
  LoginSuperAdminUseCase,
  InvalidSuperAdminCredentialsError,
  type LoginSuperAdminInput,
  type LoginSuperAdminOutput,
} from './application/uses-case/LoginSuperAdminUseCase';
export {
  RegisterSuperAdminUseCase,
  SuperAdminAlreadyExistsError,
  type RegisterSuperAdminInput,
  type RegisterSuperAdminOutput,
} from './application/uses-case/RegisterSuperAdminUseCase';

export {
  InsufficientTokenPermissionsError,
  type SuperAdminTokenPayload,
} from './application/ports/ITokenManager';

export { PrismaSuperAdminRepository } from './infrastructure/PrismaSuperAdminRepository';
export { BcryptPasswordHasher } from './infrastructure/BcryptPasswordHasher';