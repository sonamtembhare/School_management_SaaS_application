"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    AlertTriangle,
    ArrowRight,
    BookOpenCheck,
    CalendarClock,
    CalendarDays,
    ClipboardList,
    GraduationCap,
    RefreshCw,
    School,
    ShieldAlert,
    TrendingUp,
    Users,
    Wallet,
} from "lucide-react";

import { useGetDashboardQuery, useGetSchoolGalleryQuery, useGetSchoolProfileQuery } from "@/lib/api";
import { clearApiCache } from "@/store/store";
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatLongDate,
    formatNumber,
    formatPercent,
} from "@/lib/dashboard";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    AttendanceTrendChart,
    ClassStrengthChart,
    DonutChart,
    FeeTrendChart,
} from "@/components/dashboard/charts";
import {
    AnnouncementsPanel,
    AttendanceByClassTable,
    RecentActivityPanel,
    RecentPaymentsPanel,
    UpcomingExamsPanel,
    UpcomingHomeworkPanel,
} from "@/components/dashboard/panels";
import { StatCard } from "@/components/dashboard/stat-card";
import { SchoolProfileHero } from "@/components/school/school-profile-hero";
import { SchoolGallery } from "@/components/school/school-gallery";
import { SchoolImageCredits } from "@/components/school/school-image-credits";
import { SchoolImageManager } from "@/components/school/school-image-manager";
import { cn } from "@/lib/utils";

const quickLinks = [
    { label: "Students", href: "/students", icon: Users },
    { label: "Teachers", href: "/teachers", icon: GraduationCap },
    { label: "Attendance", href: "/attendance", icon: CalendarDays },
    { label: "Fees", href: "/fees", icon: Wallet },
    { label: "Exams", href: "/exams", icon: ClipboardList },
    { label: "Homework", href: "/homework", icon: BookOpenCheck },
    { label: "Timetable", href: "/timetable", icon: CalendarClock },
    { label: "Marks", href: "/marks", icon: TrendingUp },
];

const requiredReadPermissions = [
    "student:read",
    "teacher:read",
    "class:read",
    "attendance:read",
    "fee:read",
    "exam:read",
    "homework:read",
];

function getErrorStatus(error: unknown): number | undefined {
    if (typeof error !== "object" || error === null) {
        return undefined;
    }

    const status = (error as { status?: unknown }).status;

    return typeof status === "number" ? status : undefined;
}

function MiniStat({
    label,
    value,
    hint,
}: {
    label: string;
    value: string;
    hint?: string;
}) {
    return (
        <div className="rounded-xl border border-border bg-muted/20 p-3">
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {label}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
                {value}
            </p>
            {hint && (
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {hint}
                </p>
            )}
        </div>
    );
}

function DashboardSkeleton() {
    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl animate-pulse space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                        <div className="h-8 w-48 rounded-lg bg-slate-200" />
                        <div className="h-4 w-72 max-w-full rounded bg-slate-200" />
                    </div>
                    <div className="h-9 w-28 rounded-full bg-slate-200" />
                </div>

                <div className="flex gap-2 overflow-hidden">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-8 w-24 shrink-0 rounded-full bg-slate-200"
                        />
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-36 rounded-2xl bg-white ring-1 ring-slate-200"
                        />
                    ))}
                </div>

                <div className="grid gap-6 xl:grid-cols-3">
                    <div className="h-[26rem] rounded-2xl bg-white ring-1 ring-slate-200 xl:col-span-2" />
                    <div className="h-[26rem] rounded-2xl bg-white ring-1 ring-slate-200" />
                </div>

                <div className="h-[30rem] rounded-2xl bg-white ring-1 ring-slate-200" />

                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-64 rounded-2xl bg-white ring-1 ring-slate-200"
                        />
                    ))}
                </div>
            </div>
            <span className="sr-only">Loading dashboard</span>
        </div>
    );
}

function AccessDenied({ onSignIn }: { onSignIn: () => void }) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
            <Card className="w-full max-w-xl">
                <CardContent className="flex flex-col items-center py-10 text-center">
                    <div className="flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                        <ShieldAlert className="size-7" />
                    </div>
                    <h1 className="mt-5 text-xl font-semibold">
                        Dashboard access required
                    </h1>
                    <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                        The dashboard combines student, teacher, class,
                        attendance, fee, exam, and homework data. Your
                        account needs all seven read permissions to view
                        it.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                        {requiredReadPermissions.map((permission) => (
                            <code
                                key={permission}
                                className="rounded-md bg-muted px-2 py-1 text-[11px] text-muted-foreground"
                            >
                                {permission}
                            </code>
                        ))}
                    </div>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                        <Button onClick={onSignIn}>
                            Sign in with another account
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/students">
                                Go to students
                                <ArrowRight className="size-4" />
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

function DashboardError({
    title,
    description,
    onRetry,
}: {
    title: string;
    description: string;
    onRetry: () => void;
}) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
            <Card className="w-full max-w-lg">
                <CardContent className="flex flex-col items-center py-10 text-center">
                    <div className="flex size-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                        <AlertTriangle className="size-7" />
                    </div>
                    <h1 className="mt-5 text-xl font-semibold">{title}</h1>
                    <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                        {description}
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                        <Button onClick={onRetry}>
                            <RefreshCw className="size-4" />
                            Try again
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/login">Back to login</Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function DashboardPage() {
    const router = useRouter();
    const [tokenChecked, setTokenChecked] = useState(false);
    const [todayLabel, setTodayLabel] = useState("");
    const [role, setRole] = useState<string | null>(null);
    const [managerOpen, setManagerOpen] = useState(false);

    useEffect(() => {
        setTodayLabel(formatLongDate(new Date()));

        if (!localStorage.getItem("accessToken")) {
            router.replace("/login");
            return;
        }

        if (localStorage.getItem("userRole") === "ACCOUNTANT") {
            router.replace("/fees");
            return;
        }

        setRole(localStorage.getItem("userRole"));
        setTokenChecked(true);
    }, [router]);

    const {
        data,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetDashboardQuery(undefined, {
        skip: !tokenChecked,
        refetchOnMountOrArgChange: true,
    });

    const { data: schoolProfileData, isLoading: isProfileLoading } =
        useGetSchoolProfileQuery(undefined, { skip: !tokenChecked });

    const { data: galleryData, isLoading: isGalleryLoading } =
        useGetSchoolGalleryQuery(undefined, { skip: !tokenChecked });

    const canManageSchool = role === "SCHOOL_OWNER";

    const errorStatus = isError ? getErrorStatus(error) : undefined;

    useEffect(() => {
        if (errorStatus === 401) {
            localStorage.removeItem("accessToken");
            localStorage.removeItem("userRole");
            clearApiCache();
            router.replace("/login");
        }
    }, [errorStatus, router]);

    const handleSignIn = () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("userRole");
        clearApiCache();
        router.replace("/login");
    };

    if (!tokenChecked || isLoading) {
        return <DashboardSkeleton />;
    }

    if (isError && errorStatus === 403) {
        return <AccessDenied onSignIn={handleSignIn} />;
    }

    if (isError) {
        if (errorStatus === 401) {
            return (
                <DashboardError
                    title="Session expired"
                    description="Your session is no longer valid. Redirecting you to the login page."
                    onRetry={handleSignIn}
                />
            );
        }

        return (
            <DashboardError
                title="Unable to load dashboard"
                description="The dashboard could not be loaded. Check that the API is running, then try again."
                onRetry={() => refetch()}
            />
        );
    }

    const dashboard = data?.data;

    if (!dashboard) {
        return (
            <DashboardError
                title="Dashboard data unavailable"
                description="The API returned no dashboard data. Try refreshing the page."
                onRetry={() => refetch()}
            />
        );
    }

    const attendanceDateLabel = dashboard.attendance.date
        ? dashboard.attendance.isToday
            ? "Today"
            : formatDate(dashboard.attendance.date)
        : "No records";

    return (
        <div className="bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                <SchoolProfileHero
                    profile={schoolProfileData?.data}
                    isLoading={isProfileLoading}
                />

                <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight text-slate-800 md:text-3xl">
                                Dashboard
                            </h1>
                            {dashboard.academicSession ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
                                    <CalendarDays className="size-3.5" />
                                    {dashboard.academicSession.name}
                                </span>
                            ) : (
                                <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                                    No active academic session
                                </span>
                            )}
                        </div>
                        <p className="mt-1 text-sm text-slate-500">
                            {todayLabel
                                ? `${todayLabel} · A complete overview of your school.`
                                : "A complete overview of your school."}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <span className="hidden text-xs text-slate-400 sm:inline">
                            Updated {formatDateTime(dashboard.generatedAt)}
                        </span>
                        <Button
                            variant="outline"
                            onClick={() => refetch()}
                            disabled={isFetching}
                        >
                            <RefreshCw
                                className={cn(
                                    "size-4",
                                    isFetching && "animate-spin"
                                )}
                            />
                            {isFetching ? "Refreshing" : "Refresh"}
                        </Button>
                    </div>
                </header>

                <nav
                    aria-label="Dashboard quick links"
                    className="flex gap-2 overflow-x-auto pb-1"
                >
                    {quickLinks.map(({ label, href, icon: Icon }) => (
                        <Link
                            key={href}
                            href={href}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
                        >
                            <Icon className="size-3.5" />
                            {label}
                        </Link>
                    ))}
                </nav>

                <section
                    aria-label="School overview"
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6"
                >
                    <StatCard
                        label="Students"
                        value={formatNumber(
                            dashboard.overview.students.total
                        )}
                        hint={`${formatNumber(
                            dashboard.overview.students.active
                        )} active · ${formatNumber(
                            dashboard.overview.students.newThisMonth
                        )} new this month`}
                        icon={Users}
                        href="/students"
                        accent="blue"
                    />
                    <StatCard
                        label="Teachers"
                        value={formatNumber(
                            dashboard.overview.teachers.total
                        )}
                        hint={`${formatNumber(
                            dashboard.overview.teachers.active
                        )} active · ${formatNumber(
                            dashboard.overview.teachers.newThisMonth
                        )} new this month`}
                        icon={GraduationCap}
                        href="/teachers"
                        accent="emerald"
                    />
                    <StatCard
                        label="Classes"
                        value={formatNumber(
                            dashboard.overview.classes.total
                        )}
                        hint={`${formatNumber(
                            dashboard.overview.classes.sections
                        )} sections across all classes`}
                        icon={School}
                        href="/students"
                        accent="violet"
                    />
                    <StatCard
                        label="Attendance"
                        value={formatPercent(
                            dashboard.overview.attendance.rate
                        )}
                        hint={
                            dashboard.overview.attendance.total > 0
                                ? `${formatNumber(
                                      dashboard.overview.attendance
                                          .present +
                                          dashboard.overview.attendance
                                              .late
                                  )} of ${formatNumber(
                                      dashboard.overview.attendance.total
                                  )} present · ${attendanceDateLabel}`
                                : "No attendance recorded yet"
                        }
                        icon={CalendarDays}
                        href="/attendance"
                        accent="amber"
                    />
                    <StatCard
                        label="Fees collected"
                        value={formatCurrency(
                            dashboard.overview.fees.totalCollected
                        )}
                        hint={`${formatPercent(
                            dashboard.overview.fees.collectionRate
                        )} collected · ${formatCurrency(
                            dashboard.overview.fees.outstanding
                        )} outstanding`}
                        icon={Wallet}
                        href="/fees"
                        accent="rose"
                    />
                    <StatCard
                        label="Exams"
                        value={formatNumber(
                            dashboard.overview.exams.total
                        )}
                        hint={`${formatNumber(
                            dashboard.overview.exams.upcoming
                        )} upcoming · ${formatNumber(
                            dashboard.overview.exams.ongoing
                        )} ongoing`}
                        icon={ClipboardList}
                        href="/exams"
                        accent="slate"
                    />
                </section>

                <section className="grid gap-6 xl:grid-cols-3">
                    <Card className="xl:col-span-2">
                        <CardHeader>
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <CardTitle>Attendance overview</CardTitle>
                                    <CardDescription>
                                        Summary for{" "}
                                        {attendanceDateLabel.toLowerCase()}
                                        {dashboard.attendance.total > 0
                                            ? ` · ${formatNumber(
                                                  dashboard.attendance.total
                                              )} records`
                                            : ""}
                                        .
                                    </CardDescription>
                                </div>
                                <Button
                                    asChild
                                    variant="outline"
                                    size="sm"
                                >
                                    <Link href="/attendance">
                                        Open attendance
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {dashboard.attendance.total === 0 && (
                                <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                                    <span>
                                        No attendance has been recorded
                                        yet. Mark attendance to populate
                                        this section.
                                    </span>
                                    <Link
                                        href="/attendance"
                                        className="inline-flex shrink-0 items-center gap-1 font-medium text-blue-600 hover:underline"
                                    >
                                        Mark attendance
                                        <ArrowRight className="size-3.5" />
                                    </Link>
                                </div>
                            )}

                            <div className="grid items-center gap-6 lg:grid-cols-[220px_1fr]">
                                <DonutChart
                                    segments={[
                                        {
                                            label: "Present",
                                            value: dashboard.attendance
                                                .present,
                                            color: "#10b981",
                                        },
                                        {
                                            label: "Late",
                                            value: dashboard.attendance
                                                .late,
                                            color: "#f59e0b",
                                        },
                                        {
                                            label: "Absent",
                                            value: dashboard.attendance
                                                .absent,
                                            color: "#f43f5e",
                                        },
                                        {
                                            label: "Other",
                                            value: dashboard.attendance
                                                .other,
                                            color: "#cbd5e1",
                                        },
                                    ]}
                                    centerValue={formatPercent(
                                        dashboard.attendance.rate
                                    )}
                                    centerLabel="Attendance rate"
                                    ariaLabel={`Attendance rate ${formatPercent(
                                        dashboard.attendance.rate
                                    )}`}
                                />

                                <div className="min-w-0">
                                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-1">
                                        <h3 className="text-sm font-medium">
                                            7-day trend
                                        </h3>
                                        <span className="text-[11px] text-muted-foreground">
                                            {dashboard.attendance.date
                                                ? `${formatDate(
                                                      dashboard.attendance
                                                          .trend[0]?.date
                                                  )} – ${formatDate(
                                                      dashboard.attendance.date
                                                  )}`
                                                : "Last 7 days"}
                                        </span>
                                    </div>
                                    <AttendanceTrendChart
                                        trend={dashboard.attendance.trend}
                                    />
                                </div>
                            </div>

                            <div>
                                <h3 className="mb-3 text-sm font-medium">
                                    Class-wise attendance
                                </h3>
                                <AttendanceByClassTable
                                    rows={dashboard.attendance.byClass}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Class strength</CardTitle>
                            <CardDescription>
                                Enrolled students compared with section
                                capacity.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ClassStrengthChart
                                classStrength={dashboard.classStrength}
                                hasAcademicSession={Boolean(
                                    dashboard.academicSession
                                )}
                            />
                        </CardContent>
                    </Card>
                </section>

                <section>
                    <Card>
                        <CardHeader>
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <CardTitle>Fee collection</CardTitle>
                                    <CardDescription>
                                        Assignments, completed payments, and
                                        the collection position for this
                                        school.
                                    </CardDescription>
                                </div>
                                <Button
                                    asChild
                                    variant="outline"
                                    size="sm"
                                >
                                    <Link href="/fees">
                                        Open fees
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <MiniStat
                                    label="Assigned"
                                    value={formatCurrency(
                                        dashboard.fees.totalAssigned
                                    )}
                                    hint={`${formatNumber(
                                        dashboard.fees.statusCounts.total
                                    )} fee assignments`}
                                />
                                <MiniStat
                                    label="Collected"
                                    value={formatCurrency(
                                        dashboard.fees.totalCollected
                                    )}
                                    hint={`${formatPercent(
                                        dashboard.fees.collectionRate
                                    )} collection rate`}
                                />
                                <MiniStat
                                    label="Outstanding"
                                    value={formatCurrency(
                                        dashboard.fees.outstanding
                                    )}
                                    hint="Remaining balance"
                                />
                                <MiniStat
                                    label="This month"
                                    value={formatCurrency(
                                        dashboard.fees.thisMonthCollected
                                    )}
                                    hint="Completed payments"
                                />
                            </div>

                            <div className="grid items-center gap-6 lg:grid-cols-[220px_1fr]">
                                <DonutChart
                                    segments={[
                                        {
                                            label: "Paid",
                                            value: dashboard.fees
                                                .statusCounts.paid,
                                            color: "#10b981",
                                        },
                                        {
                                            label: "Partial",
                                            value: dashboard.fees
                                                .statusCounts.partial,
                                            color: "#f59e0b",
                                        },
                                        {
                                            label: "Pending",
                                            value: dashboard.fees
                                                .statusCounts.pending,
                                            color: "#3b82f6",
                                        },
                                        {
                                            label: "Other",
                                            value: dashboard.fees
                                                .statusCounts.other,
                                            color: "#cbd5e1",
                                        },
                                    ]}
                                    centerValue={formatPercent(
                                        dashboard.fees.collectionRate
                                    )}
                                    centerLabel="Collection rate"
                                    ariaLabel={`Fee collection rate ${formatPercent(
                                        dashboard.fees.collectionRate
                                    )}`}
                                />

                                <div className="min-w-0">
                                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-1">
                                        <h3 className="text-sm font-medium">
                                            Monthly collection
                                        </h3>
                                        <span className="text-[11px] text-muted-foreground">
                                            Last 6 months
                                        </span>
                                    </div>
                                    <FeeTrendChart
                                        trend={dashboard.fees.trend}
                                    />
                                </div>
                            </div>

                            <RecentPaymentsPanel
                                payments={dashboard.fees.recentPayments}
                            />
                        </CardContent>
                    </Card>
                </section>

                <section
                    aria-label="Upcoming and recent activity"
                    className="grid gap-6 md:grid-cols-2 xl:grid-cols-4"
                >
                    <UpcomingExamsPanel
                        exams={dashboard.upcomingExams}
                    />
                    <UpcomingHomeworkPanel
                        homework={dashboard.upcomingHomework}
                    />
                    <AnnouncementsPanel
                        announcements={dashboard.announcements}
                    />
                    <RecentActivityPanel
                        activity={dashboard.recentActivity}
                    />
                </section>

                <SchoolGallery
                    gallery={galleryData?.data}
                    isLoading={isGalleryLoading}
                    isAdmin={canManageSchool}
                    onManage={() => setManagerOpen(true)}
                />

                <SchoolImageCredits />

                {canManageSchool && (
                    <SchoolImageManager
                        open={managerOpen}
                        onOpenChange={setManagerOpen}
                        profile={schoolProfileData?.data}
                        gallery={galleryData?.data}
                    />
                )}

                <footer className="pb-2 text-center text-[11px] text-slate-400">
                    Showing data as of{" "}
                    {formatDateTime(dashboard.generatedAt)}. Use refresh to
                    load the latest school records.
                </footer>
            </div>
        </div>
    );
}
