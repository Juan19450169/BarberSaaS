import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface SuperAdminProfile {
    id: string;
    email: string;
    name: string;
    }

    export interface SuperAdminAuthState {
    token: string | null;
    admin: SuperAdminProfile | null;
    }

    const STORAGE_KEY = 'barbersaas_superadmin_auth';

    function loadInitialState(): SuperAdminAuthState {
    if (typeof window === 'undefined') return { token: null, admin: null };
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return { token: null, admin: null };
        const parsed = JSON.parse(raw) as Partial<SuperAdminAuthState>;
        return {
        token: typeof parsed.token === 'string' ? parsed.token : null,
        admin: parsed.admin ?? null,
        };
    } catch {
        return { token: null, admin: null };
    }
    }

    export function persistSuperAdminAuth(state: SuperAdminAuthState): void {
    if (typeof window === 'undefined') return;
    try {
        if (!state.token) {
        window.localStorage.removeItem(STORAGE_KEY);
        } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        }
    } catch {
        // ignore storage errors
    }
    }

    const superAdminAuthSlice = createSlice({
    name: 'superAdminAuth',
    initialState: loadInitialState,
    reducers: {
        setSuperAdminCredentials: (
        state,
        action: PayloadAction<{ token: string; admin: SuperAdminProfile | null }>,
        ) => {
        state.token = action.payload.token;
        state.admin = action.payload.admin;
        },
        clearSuperAdminCredentials: (state) => {
        state.token = null;
        state.admin = null;
        },
    },
    });

    export const { setSuperAdminCredentials, clearSuperAdminCredentials } =
    superAdminAuthSlice.actions;
export default superAdminAuthSlice.reducer;