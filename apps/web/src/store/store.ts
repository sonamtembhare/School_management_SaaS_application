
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
