import {Prisma,type PrismaClient,type User as UserModel,} from '@prisma/client';
import type { IUserRepository } from '../domain/IUserRepository';
import { User, type UserRole, type UserStatus } from '../domain/User';

export type UserRepositoryErrorCode = 
| 'EMAIL_ALREADY_EXISTS'
| 'USER_ID_CONFLICT'
| 'PERSISTENCE_FAILURE';


export class UserRepositoryError extends Error {
  constructor(
    public readonly code: UserRepositoryErrorCode,
    message: string,
    public readonly cause?: unknown
  ) {
    super(message);
    this.name = 'UserRepositoryError';
  }
}

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient){}

  async findByEmail(email: string, tenantId: string): Promise<User | null> {
    try {
      // Requiere @@unique([tenantId, email]) en el schema.
      const row = await this.prisma.user.findFirst({
        where: {
            email: email.trim().toLowerCase(),
            tenantId,
            
        },
      });

      return row ? this.toDomain(row) : null;
    } catch (error: unknown) {
      throw this.toRepositoryError(error, 'Filed to find user by email');
    }
  }

  async findById(id: string, tenantId: string): Promise<User | null> {
    try {
      const row = await this.prisma.user.findFirst({ 
        where: { 
          id,
          tenantId 
        },
      });

      return row ? this.toDomain(row) : null;
    } catch (error: unknown) {
      throw this.toRepositoryError(error, 'Failed to find user by id');
    }
  }

  async save(user: User): Promise<void>{
    const { id, tenantId, email, passwordHash, role, status } =
    user.toPrimitives();

    try {
      await this.prisma.$transaction(async (tx) => {
        //El where incluye tenantId: nunca modifica filas de otro tenant.
        const { count } = await tx.user.updateMany({
          where: { id, tenantId },
          data: { email, passwordHash, role, status },
        });

        if (count === 0) {
          await tx.user.create({
            data: { id, tenantId, email, passwordHash, role, status },
          });
        }
      });
    } catch (error: unknown) {
      throw this.toRepositoryError(error, 'Filed to save user');
    }
  }

  private toDomain(row: UserModel): User {
    return User.create({
      id: row.id,
      tenantId: row.tenantId,
      email: row.email,
      passwordHash: row.passwordHash,
      role: row.role,
      status: row.status,
    });
  }

  private toRepositoryError(
    error: unknown,
    fallbackMessage: string,
  ): UserRepositoryError {
    if(error instanceof Prisma.PrismaClientKnownRequestError) {
      if(error.code === 'P2002') {
        const target = Array.isArray(error.meta?.target)
        ? (error.meta.target as string[])
        : [];

        if (target.includes('email')) {
          return new UserRepositoryError(
            'EMAIL_ALREADY_EXISTS',
            'Email already registered for this tenent',
            error,
          );
        }

        return new UserRepositoryError(
          'USER_ID_CONFLICT',
          'User id already exists',
          error,
        );
      }
    }

    return new UserRepositoryError('PERSISTENCE_FAILURE', fallbackMessage, error);
  }
}

