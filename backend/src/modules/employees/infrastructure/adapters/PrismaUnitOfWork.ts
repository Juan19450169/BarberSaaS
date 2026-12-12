import type { PrismaClient } from '@prisma/client';
import type { TransactionContext } from '../../../../shared/database/TransactionContext';
import type { IUnitOfWork } from '../../application/ports/IUnitOfWork';

export class PrismaUnitOfWork implements IUnitOfWork {
    constructor(private readonly prisma: PrismaClient) {}

    run<T>(work: (ctx: TransactionContext) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) => work(tx));
    }
}