
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const api = createApi({
    reducerPath: "api",
    baseQuery: fetchBaseQuery({
        baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000",
    }),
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
