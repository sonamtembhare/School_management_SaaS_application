
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { tokenStorage } from "../features/auth/tokenStorage";

const baseQuery = fetchBaseQuery({
    baseUrl: process.env.EXPO_PUBLIC_API_URL || "http://192.168.1.22:5000",

    prepareHeaders: async (headers) => {
        const accessToken = await tokenStorage.getAccessToken();

        if (accessToken) {
            headers.set("Authorization", `Bearer ${accessToken}`);
        }

        return headers;
    },
});

export const api = createApi({
    reducerPath: "api",
    baseQuery,
    tagTypes: ["Auth", "Students", "Teachers", "Classes"],
    endpoints: (builder) => ({
        getHealth: builder.query<
            { success: boolean; message: string },
            void
        >({
            query: () => "/",
        }),
    }),
});

export const { useGetHealthQuery } = api;
