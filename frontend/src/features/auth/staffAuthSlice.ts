import {
    createSlice,
    type Dispatch,
    type PayloadAction,
    type UnknownAction,
} from '@reduxjs/toolkit';
import type { StaffAuthState, StaffSession } from '@/features/auth/auth.types';
import { decodeJwt, isExpired, isRecord } from '@/features/auth/jwt';
import { isStaffRole } from '@/features/auth/permissions';


export const STAFF_TOKEN_KEY = 'staff_access_token';
export const STAFF_USER_KEY = 'staff_user';
export const STAFF_LAST_TENANT_KEY = 'staff_last_tenant_id';

const initialState: StaffAuthState = {
    token: null,
    tenantId: null,
    user: null,
    isHydrated: false
}

const readPersistedSession = (): StaffSession | null => {
    if(typeof window === 'undefined') return null;

    try {
        const token = window.localStorage.getItem(STAFF_TOKEN_KEY);
        const rawUser = window.localStorage.getItem(STAFF_USER_KEY);
        if(!token || !rawUser) 
            return null;

        const claims = decodeJwt(token);
        if(!claims || isExpired(claims)) 
            return null;

        const role = claims.role;
        if(!isStaffRole(role))
            return null;

        const stored: unknown = JSON.parse(rawUser);
        if (!isRecord(stored) || typeof stored.email !== 'string' || typeof stored.fullName !== 'string') {
            return null;
    }

    return {
        token,
        tenantId: claims.tenantId,
        user: { id: claims.sub, email: stored.email, fullName: stored.fullName, role}
    };

    } catch (error) {
        console.error('[staffAuth] No se pudo leer la sesión persistida', error);
        return null;
    }
};

export const readLastTenantId = (): string | null => {
    if(typeof window === 'undefined')
        return null;

    try {
        return window.localStorage.getItem(STAFF_LAST_TENANT_KEY)
    } catch {
        return null;
    }
};

/** No actúa antes de hidratar para no borrar una sesión aún no leída. */
export const persistStaffAuth = (state: StaffAuthState): void => {
    if(typeof window === 'undefined' || !state.isHydrated)
        return;

    try {
        if (state.token && state.user && state.tenantId) {
        window.localStorage.setItem(STAFF_TOKEN_KEY, state.token);
        window.localStorage.setItem(STAFF_USER_KEY, JSON.stringify(state.user));
        window.localStorage.setItem(STAFF_LAST_TENANT_KEY, state.tenantId);
    } else {
      // El último tenant se conserva a propósito para redirigir al login correcto.
        window.localStorage.removeItem(STAFF_TOKEN_KEY);
        window.localStorage.removeItem(STAFF_USER_KEY);
    }
    } catch (error) {
        console.error('[staffAuth] No se pudo persistir la sesión', error);
    }
};

const staffAuthSlice = createSlice({
    name: 'staffAuth',
    initialState,
    reducers: {
        setCredentials(state, action: PayloadAction<StaffSession>) {
            state.token = action.payload.token;
            state.tenantId = action.payload.tenantId;
            state.user = action.payload.user;
            state.isHydrated = true;
        },

        logout(state) {
            state.token = null;
            state.tenantId = null;
            state.user = null;
            state.isHydrated = true;
        },

        hydrated(state, action: PayloadAction<StaffSession | null>) {
            if(action.payload) {
                state.token = action.payload.token;
                state.tenantId = action.payload.tenantId;
                state.user = action.payload.user;
            }
            state.isHydrated = true;
        }
    }
});

export const { setCredentials, logout, hydrated } = staffAuthSlice.actions;
export default staffAuthSlice.reducer;

type AppThunk = (dispatch: Dispatch<UnknownAction>) => void;

export const hydrateAuth = (): AppThunk => (dispatch) => {
    dispatch(hydrated(readPersistedSession()));
}
