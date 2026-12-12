import { configureStore } from '@reduxjs/toolkit';
import { staffApi } from '@/lib/redux/staffApi';
import { superAdminApi } from '@/lib/redux/superAdminApi';
import staffAuthReducer, { persistStaffAuth } from '@/features/auth/staffAuthSlice';
import superAdminAuthReducer, {
    persistSuperAdminAuth,
    } from '@/features/superadmin/superAdminAuthSlice';

    export const makeStore = () => {
    const store = configureStore({
        reducer: {
        [staffApi.reducerPath]: staffApi.reducer,
        [superAdminApi.reducerPath]: superAdminApi.reducer,
        staffAuth: staffAuthReducer,
        superAdminAuth: superAdminAuthReducer,
        },
        middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(staffApi.middleware, superAdminApi.middleware),
    });

    let previousStaff = store.getState().staffAuth;
    let previousSuperAdmin = store.getState().superAdminAuth;

    store.subscribe(() => {
        const state = store.getState();
        if (state.staffAuth !== previousStaff) {
        previousStaff = state.staffAuth;
        persistStaffAuth(state.staffAuth);
        }
        if (state.superAdminAuth !== previousSuperAdmin) {
        previousSuperAdmin = state.superAdminAuth;
        persistSuperAdminAuth(state.superAdminAuth);
        }
    });

    return store;
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];