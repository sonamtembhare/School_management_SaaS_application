
import { configureStore } from "@reduxjs/toolkit";
import { api } from "@/lib/api";
import { superAdminApi } from "@/lib/api";

export const store = configureStore({
    reducer: {
        [api.reducerPath]: api.reducer,
        [superAdminApi.reducerPath]: superAdminApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(api.middleware, superAdminApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Clear all cached tenant/platform API data whenever the authenticated
// account changes, so a previous user's data is never shown after switching
// accounts in the same browser session.
export function clearApiCache() {
    store.dispatch(api.util.resetApiState());
    store.dispatch(superAdminApi.util.resetApiState());
}
