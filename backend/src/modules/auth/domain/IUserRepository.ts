import type { User } from './User.ts'

export interface IUserRepository {
    /* Busca por Email dentro de un tenant específico */

    findByEmail(email: string, tenantId: string): Promise<User | null>;

    /**
   * ATENCIÓN: no recibe tenantId (firma solicitada). El id es UUID global,
   * pero el caso de uso debe validar que user.tenantId coincida con el del contexto.
   * Recomendado: migrar a findById(id, tenantId).
   */

    findById(id: string, tenantId: string): Promise<User | null>;

    /* Crea o Actualiza. El tenantId del usuario es inmutable una vez persistido */

    save(user: User): Promise<void>;

}