import {
  Prisma,
  type PrismaClient,
  type User as UserModel,} from '@prisma/client';
import type { TransactionContext } from '../../../shared/database/TransactionContext';
import type { IUserRepository } from '../domain/IUserRepository';
import { User, type UserRole } from '../domain/User';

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

  async findByEmail(
    email: string, 
    tenantId: string,
    ctx?: TransactionContext
    ): Promise<User | null> {

    try {
      // Requiere @@unique([tenantId, email]) en el schema.
      const row = await this.client(ctx).user.findUnique({
        where: {
            tenantId_email: {
              tenantId,
              email: email.trim().toLowerCase()
            }
            
        },
      });

      return row ? this.toDomain(row) : null;
    } catch (error: unknown) {
      throw this.toRepositoryError(error, 'Filed to find user by email');
    }
  }

  async findById(id: string, ctx?: TransactionContext): Promise<User | null> {
    try {
      const row = await this.client(ctx).user.findUnique({ 
        where: { id }
      });

      return row ? this.toDomain(row) : null;
    } catch (error: unknown) {
      throw this.toRepositoryError(error, 'Failed to find user by id');
    }
  }

  async findByIdAndTenant(
    id: string, 
    tenantId: string, 
    ctx?: TransactionContext
  ): Promise <User | null> {
    try {
      const row =
      await this.client(ctx).user.findFirst({
        where: {
          id,
          tenantId
        }
      });
      return row ? this.toDomain(row) : null;
    } catch (error: unknown) {
      throw this.toRepositoryError(error, 'Failed to find user by id and tenant');
    }
    
  }

  async findAllByTenant(
    tenantId: string, 
    ctx?: TransactionContext
  ): Promise<User[]> {
    try {
      const rows = await this.client(ctx).user.findMany({
        where: { tenantId },
        orderBy: { email: 'asc'}
      });
      return rows.map((row) => this.toDomain(row));
    } catch (error: unknown) {
      throw this.toRepositoryError(error, 'Failed to list users by tenant')
    }
  }
  async save(
    user: User, 
    ctx?: TransactionContext
    ): Promise<void> {
    const { 
      id,
      tenantId,
      email,
      passwordHash,
      fullName,
      role, 
      status
    } = user.toPrimitives();
    try {
      await this.run(ctx, async (tx) => {
        //El where incluye tenantId: nunca modifica filas de otro tenant
        const { count } = await tx.user.updateMany({
          where: { 
            id,
            tenantId
          },
          data: {
            email,
            passwordHash,
            fullName,
            role,
            status
          }
        });

        if(count === 0) {
          await tx.user.create({
            data: {
              id,
              tenantId,
              email,
              passwordHash,
              fullName,
              role,
              status
            }
          })
        }
      })
    } catch (error: unknown) {
      throw this.toRepositoryError(error, 'Failed to save user');
    }
  }

  private client(ctx?: TransactionContext): Prisma.TransactionClient {
    return ctx ?? this.prisma;
  }

  private run<T>(
    ctx: TransactionContext | undefined,
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return ctx !== undefined ? work(ctx) : this.prisma.$transaction(work);
  }

  private toDomain(row: UserModel): User {
    return User.create({
      id: row.id,
      tenantId: row.tenantId,
      email: row.email,
      passwordHash: row.passwordHash,
      fullName: row.fullName,
      role: row.role as UserRole,
      status: row.status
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

