import type { TransactionContext } from '../../../../shared/database/TransactionContext';


export interface IUnitOfWork {
    run<T>(work: (ctx: TransactionContext) => Promise<T>): Promise<T>;
}