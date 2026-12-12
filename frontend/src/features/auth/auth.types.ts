export type UserRole = 'OWNER' | 'ADMIN' | 'BARBER' | 'RECEPTIONIST' | 'CUSTOMER';
export type StaffRole = Exclude<UserRole, 'CUSTOMER'>;

export interface LoginRequest {
    tenantId: string;
    email: string;
    password: string;
}

export interface LoginResponse {
    accessToken: string;
}

export interface RegisterRequest {
    email: string;
    password: string;
    role: UserRole;
}

export interface RegisterResponse {
    userId: string;
    tenantId: string;
    email: string;
    role: UserRole
}

export interface ApiErrorBody {
    error: { code: string; message: string };
}

export interface JwtClaims {
    sub: string;
    tenantId: string;
    role: UserRole;
    iat: number;
    exp: number;
    iss?: string;
}

export interface AuthUser {
    id: string;
    email: string;
    fullName: string;
    role: UserRole;
}

export interface StaffSession {
    token: string;
    tenantId: string;
    user: AuthUser;
}

export interface StaffAuthState {
    token: string | null;
    tenantId: string | null;
    user: AuthUser | null;
    isHydrated: boolean;
}


export type LoginArgs = LoginRequest;