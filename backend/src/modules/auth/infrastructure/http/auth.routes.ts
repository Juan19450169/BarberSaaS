import { Router } from 'express';
import type { PrismaClient } from "@prisma/client/extension";
import { PrismaUserRepository } from "../PrismaUserRepository";
import { BcryptPasswordHasher } from "../BcryptPasswordHasher";
import { JwtTokenManager } from "../JwtTokenManager";
import { RegisterUserUseCase } from "../../application/uses-case/RegisterUserUseCase";
import { LoginUserUseCase } from "../../application/uses-case/LoginUserUseCase";
import { AuthController } from './AuthController';

export function createAuthRouter(prisma: PrismaClient): Router {
    const userRepository = new PrismaUserRepository(prisma);
    const passwordHasher = new BcryptPasswordHasher();
    const tokenManager = JwtTokenManager.fromEnv();

    const registerUserUseCase = new RegisterUserUseCase(userRepository, passwordHasher);
    const loginUserUseCase = new LoginUserUseCase(
        userRepository,
        passwordHasher,
        tokenManager
    );

    const controller = new AuthController(registerUserUseCase, loginUserUseCase);

    const router = Router();

    router.post('/register', controller.register);
    router.post('/login', controller.login);

    return router;
}