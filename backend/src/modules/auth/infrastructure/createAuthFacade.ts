import type { PrismaClient } from '@prisma/client';
import { AuthFacade } from '../application/AuthFacade';
import { ListUserByTenantUseCase } from '../application/uses-case/ListUsersByTenantUseCase'; 
import { RegisterUserUseCase } from '../application/uses-case/RegisterUserUseCase';
import { BcryptPasswordHasher } from './BcryptPasswordHasher';
import { PrismaUserRepository } from './PrismaUserRepository';

export function createAuthFacade(prisma: PrismaClient): AuthFacade {
    const userRepository = new PrismaUserRepository(prisma);
    const passwordHasher = new BcryptPasswordHasher();

return new AuthFacade(
    new RegisterUserUseCase(userRepository, passwordHasher),
    new ListUserByTenantUseCase(userRepository),
    userRepository,
    );
}