import type { JwtClaims, UserRole } from "@/features/auth/auth.types";

const USER_ROLES: readonly UserRole[] = [ "OWNER", "ADMIN", "BARBER", "RECEPTIONIST", "CUSTOMER" ];

export const isRecord = (value: unknown): value is Record<string, unknown> => 
    typeof value === 'object' && value !== null;

export const isUserRole = (value: unknown): value is UserRole =>
    typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);

const decodeBase64Url = (input: string): string => {
    const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
}

/** Decodifica el payload sin verificar firma (la verificación es del backend). */

export const decodeJwt = (token: string): JwtClaims | null => {
    const parts = token.split('.');
    const payload = parts[1];
    if(parts.length !== 3 || !payload) return null;

    try {
        const parsed: unknown = JSON.parse(decodeBase64Url(payload));
        if(
            !isRecord(parsed) ||
            typeof parsed.sub !== 'string' ||
            typeof parsed.tenantId !== 'string' ||
            !isUserRole(parsed.role) ||
            typeof parsed.iat !== 'number' ||
            typeof parsed.exp !== 'number'
        ){
            return null;
        }

        const claims: JwtClaims = {
            sub: parsed.sub,
            tenantId: parsed.tenantId,
            role: parsed.role,
            iat: parsed.iat,
            exp: parsed.exp
        };
        if(typeof parsed.iss === 'string') claims.iss = parsed.iss;
        return claims;
    } catch (error) {
        return null;
    }
};

export const isExpired = (claims: JwtClaims, nowMs: number = Date.now()): boolean =>
    claims.exp * 1000 <= nowMs;