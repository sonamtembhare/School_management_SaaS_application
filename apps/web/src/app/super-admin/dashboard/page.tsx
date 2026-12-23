"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    AlertTriangle,
    BarChart2,
    Building,
    Users as UsersIcon,
    Clock,
    Shield,
    CheckCircle,
    XCircle,
    RefreshCw,
    ArrowRight,
} from "lucide-react";

import { useGetPlatformOverviewQuery } from "@/lib/api";
import { clearApiCache } from "@/store/store";
import {
    formatNumber,
    formatPercent,
} from "@/lib/dashboard";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

function PlatformOverviewSkeleton() {
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-slate-200 p-4 h-32 animate-pulse" />
            <div className="rounded-2xl bg-slate-200 p-4 h-32 animate-pulse" />
            <div className="rounded-2xl bg-slate-200 p-4 h-32 animate-pulse" />
            <div className="rounded-2xl bg-slate-200 p-4 h-32 animate-pulse" />
        </div>
    );
}

function StatusBadge({ label, isActive }: { label: string; isActive: boolean }) {
    return (
        <span
            className={isActive
                ? "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-800"
                : "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium bg-red-100 text-red-800"
            }
        >
            {isActive ? "Active" : "Suspended"}
        </span>
    );
}

export default function SuperAdminDashboardPage() {
    const router = useRouter();
    const [tokenChecked, setTokenChecked] = useState(false);

    useEffect(() => {
        if (!localStorage.getItem("platformAccessToken")) {
            router.replace("/super-admin/login");
            return;
        }
        setTokenChecked(true);
    }, [router]);

    const {
        data,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetPlatformOverviewQuery(undefined, {
        skip: !tokenChecked,
        refetchOnMountOrArgChange: true,
    });

    const errorStatus = isError ? (error as { status?: number }).status : undefined;

    useEffect(() => {
        if (errorStatus === 401) {
            localStorage.removeItem("platformAccessToken");
            localStorage.removeItem("platformRefreshToken");
            clearApiCache();
            router.replace("/super-admin/login");
        }
    }, [errorStatus, router]);

    if (!tokenChecked || isLoading) {
        return <PlatformOverviewSkeleton />;
    }

    if (isError && errorStatus === 403) {
        return <AccessDenied />;
    }

    if (isError) {
        const errorMessage = error instanceof Error
            ? error.message
            : (error as { data?: { message: string } }).data?.message
            || "Unknown error";
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
                <div className="bg-white rounded-xl p-6 shadow-md text-center">
                    <p className="text-red-600">{errorMessage}</p>
                    <Button onClick={() => refetch()}>Retry</Button>
                    <Button asChild variant="outline">
                        <Link href="/super-admin/login">Sign in again</Link>
                    </Button>
                </div>
            </div>
        );
    }

    const overview = data;

    if (!overview) {
        return <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">No overview data available</div>;
    }

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-800 md:text-3xl">
                            Platform Overview
                        </h1>
                        <p className="text-sm text-slate-500">
                            Manage all registered schools and tenants across the platform
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="outline"
                            onClick={() => refetch()}
                            disabled={isFetching}
                        >
                            <RefreshCw className="size-4" />
                            Refresh
                        </Button>
                    </div>
                </header>

                <section
                    aria-label="Platform statistics"
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                    <Card className="p-6 rounded-xl shadow-sm border border-slate-200">
                        <CardHeader>
                            <CardTitle>Total Schools</CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-baseline gap-2">
                            <span className="text-4xl font-bold text-slate-800">
                                {overview.totalSchools}
                            </span>
                            <span className="text-sm text-slate-500">schools</span>
                        </CardContent>
                    </Card>

                    <Card className="p-6 rounded-xl shadow-sm border border-slate-200">
                        <CardHeader>
                            <CardTitle>Active Schools</CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-baseline gap-2">
                            <span className="text-4xl font-bold text-emerald-600">
                                {overview.activeSchools}
                            </span>
                            <span className="text-sm text-slate-500">active</span>
                        </CardContent>
                    </Card>

                    <Card className="p-6 rounded-xl shadow-sm border border-slate-200">
                        <CardHeader>
                            <CardTitle>Suspended Schools</CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-baseline gap-2">
                            <span className="text-4xl font-bold text-rose-600">
                                {overview.suspendedSchools}
                            </span>
                            <span className="text-sm text-slate-500">suspended</span>
                        </CardContent>
                    </Card>

                    <Card className="p-6 rounded-xl shadow-sm border border-slate-200">
                        <CardHeader>
                            <CardTitle>Total Users</CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-baseline gap-2">
                            <span className="text-4xl font-bold text-slate-800">
                                {overview.totalUsers}
                            </span>
                            <span className="text-sm text-slate-500">users</span>
                        </CardContent>
                    </Card>
                </section>

                <section
                    aria-label="Tenant management"
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                >
                    <Card className="p-6 rounded-xl shadow-sm border border-slate-200">
                        <CardHeader>
                            <CardTitle>School Management</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-slate-500 mb-4">
                                Use the navigation links to manage individual schools,
                                activate or suspend accounts, and view school details.
                            </p>

                            <div className="space-y-3">
                                <Link
                                    href="/super-admin/schools"
                                    className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-100 transition-colors">
                                    <Building className="size-4" />
                                    View All Schools
                                </Link>

                                <Link
                                    href="/super-admin/schools/create"
                                    className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-600 hover:bg-green-100 transition-colors">
                                    <Building className="size-4" />
                                    Register New School
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                </section>
            </div>
        </div>
    );
}

function AccessDenied() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
            <Card className="w-full max-w-md">
                <CardContent className="flex flex-col items-center py-10 text-center">
                    <div className="flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                        <AlertTriangle className="size-7" />
                    </div>
                    <h1 className="mt-5 text-xl font-semibold">
                        Access Denied
                    </h1>
                    <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                        You do not have SUPER_ADMIN privileges to view this dashboard.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                        <Button onClick={() => {
                            const r = useRouter();
                            r.replace("/super-admin/login");
                        }}>
                            Sign in with different account
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/login">Sign in as School Admin</Link>
                            <ArrowRight className="size-4" />
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}