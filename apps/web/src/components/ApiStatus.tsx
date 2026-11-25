
"use client";

import { useGetHealthQuery } from "@/lib/api";

export default function ApiStatus() {
    const { data, isLoading, isError } = useGetHealthQuery();

    if (isLoading) {
        return <p>Connecting to Backend...</p>;
    }

    if (isError) {
        return <p>Backend connection failed.</p>;
    }

    return (
        <div className="mt-5 rounded-lg bg-green-100 p-4 text-green-800">
            <h2 className="font-bold">Backend Status: Connected</h2>
            <p>{data?.message}</p>
        </div>
    );
}
