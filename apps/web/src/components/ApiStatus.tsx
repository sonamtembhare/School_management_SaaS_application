
"use client";

import { useGetHealthQuery } from "@/lib/api";

export default function ApiStatus() {
    const { data, isLoading, isError } = useGetHealthQuery();

    if (isLoading) {
        return (
            <div className="mt-5 rounded-lg border bg-card p-4 text-sm text-muted-foreground">
                Connecting to backend...
            </div>
        );
    }

    if (isError) {
        return (
            <div className="mt-5 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
                <h2 className="font-semibold text-destructive">
                    Backend connection failed
                </h2>
            </div>
        );
    }

    return (
        <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950">
            <h2 className="font-semibold text-green-700 dark:text-green-400">
                Backend Status: Connected
            </h2>
            <p className="mt-1 text-sm text-green-600 dark:text-green-300">
                {data?.message}
            </p>
        </div>
    );
}
