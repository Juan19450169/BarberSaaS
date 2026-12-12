import { SuperAdmin } from './SuperAdmin';

export interface ISuperAdminRepository {
    findByEmail(email: string): Promise<SuperAdmin | null>;
    save(superAdmin: SuperAdmin): Promise<void>;
}