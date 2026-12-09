import Link from "next/link";
import {
    ArrowRight,
    BookOpenCheck,
    CalendarDays,
    ClipboardList,
    CreditCard,
    Megaphone,
    UserPlus,
    type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatNumber,
    formatPercent,
    formatRelativeDays,
    formatAudience,
    getInitials,
    getStatusBadgeClass,
    type DashboardData,
} from "@/lib/dashboard";
import { cn } from "@/lib/utils";

function PanelLink({
    href,
    label = "View all",
}: {
    href: string;
    label?: string;
}) {
    return (
        <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-foreground"
        >
            {label}
            <ArrowRight className="size-3.5" />
        </Link>
    );
}

function EmptyPanel({
    icon: Icon,
    title,
    description,
    href,
    action,
}: {
    icon: LucideIcon;
    title: string;
    description: string;
    href?: string;
    action?: string;
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Icon className="size-5" />
            </div>
            <p className="mt-3 text-sm font-medium">{title}</p>
            <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
                {description}
            </p>
            {href && action && (
                <Link
                    href={href}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                >
                    {action}
                    <ArrowRight className="size-3.5" />
                </Link>
            )}
        </div>
    );
}

function dateParts(value: string) {
    const [, month, day] = value.split("-").map(Number);
    const date = new Date(2000, month - 1, day);

    return {
        month: new Intl.DateTimeFormat("en-IN", {
            month: "short",
        }).format(date),
        day: String(day),
    };
}

function StatusBadge({ status }: { status: string }) {
    return (
        <Badge
            variant="outline"
            className={cn(
                "h-5 capitalize",
                getStatusBadgeClass(status)
            )}
        >
            {status.replace(/[_-]+/g, " ")}
        </Badge>
    );
}

export function UpcomingExamsPanel({
    exams,
}: {
    exams: DashboardData["upcomingExams"];
}) {
    return (
        <Card className="h-full">
            <CardHeader>
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <CardTitle>Upcoming exams</CardTitle>
                        <CardDescription>
                            Scheduled assessments that are coming up.
                        </CardDescription>
                    </div>
                    <PanelLink href="/exams" />
                </div>
            </CardHeader>
            <CardContent className="flex-1">
                {exams.length === 0 ? (
                    <EmptyPanel
                        icon={CalendarDays}
                        title="No upcoming exams"
                        description="Scheduled exams will appear here once they are added."
                        href="/exams"
                        action="Go to exams"
                    />
                ) : (
                    <ul className="divide-y">
                        {exams.map((exam) => {
                            const parts = dateParts(exam.examDate);

                            return (
                                <li
                                    key={exam.id}
                                    className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                                        <span className="text-[9px] font-semibold uppercase tracking-wide">
                                            {parts.month}
                                        </span>
                                        <span className="text-base font-semibold leading-4">
                                            {parts.day}
                                        </span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="truncate text-sm font-medium">
                                                {exam.name}
                                            </p>
                                            <StatusBadge
                                                status={exam.status}
                                            />
                                        </div>
                                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                            {exam.className} ·{" "}
                                            {exam.subjectName}
                                        </p>
                                        <p className="mt-1 text-[11px] font-medium text-blue-600">
                                            {formatRelativeDays(
                                                exam.daysUntil
                                            )}{" "}
                                            · max{" "}
                                            {formatNumber(exam.maxMarks)}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

export function UpcomingHomeworkPanel({
    homework,
}: {
    homework: DashboardData["upcomingHomework"];
}) {
    return (
        <Card className="h-full">
            <CardHeader>
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <CardTitle>Homework due</CardTitle>
                        <CardDescription>
                            Published assignments with upcoming due dates.
                        </CardDescription>
                    </div>
                    <PanelLink href="/homework" />
                </div>
            </CardHeader>
            <CardContent className="flex-1">
                {homework.length === 0 ? (
                    <EmptyPanel
                        icon={BookOpenCheck}
                        title="No homework due"
                        description="Published homework with a future due date will appear here."
                        href="/homework"
                        action="Go to homework"
                    />
                ) : (
                    <ul className="divide-y">
                        {homework.map((item) => {
                            const parts = dateParts(item.dueDate);

                            return (
                                <li
                                    key={item.id}
                                    className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                        <span className="text-[9px] font-semibold uppercase tracking-wide">
                                            {parts.month}
                                        </span>
                                        <span className="text-base font-semibold leading-4">
                                            {parts.day}
                                        </span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">
                                            {item.title}
                                        </p>
                                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                            {item.className}-
                                            {item.sectionName} ·{" "}
                                            {item.subjectName}
                                        </p>
                                        <p className="mt-1 text-[11px] font-medium text-emerald-600">
                                            {formatRelativeDays(
                                                item.daysUntil
                                            )}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

export function AnnouncementsPanel({
    announcements,
}: {
    announcements: DashboardData["announcements"];
}) {
    return (
        <Card className="h-full">
            <CardHeader>
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <CardTitle>Announcements</CardTitle>
                        <CardDescription>
                            The latest notices published to the school.
                        </CardDescription>
                    </div>
                    <Megaphone className="mt-0.5 size-4 text-muted-foreground" />
                </div>
            </CardHeader>
            <CardContent className="flex-1">
                {announcements.length === 0 ? (
                    <EmptyPanel
                        icon={Megaphone}
                        title="No announcements yet"
                        description="Published announcements will appear here."
                    />
                ) : (
                    <ul className="space-y-4">
                        {announcements.map((announcement) => (
                            <li
                                key={announcement.id}
                                className="rounded-xl border border-border bg-muted/20 p-3"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-medium">
                                        {announcement.title}
                                    </p>
                                    <Badge
                                        variant="secondary"
                                        className="h-5 shrink-0 capitalize"
                                    >
                                        {formatAudience(
                                            announcement.targetAudience
                                        )}
                                    </Badge>
                                </div>
                                <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                                    {announcement.content}
                                </p>
                                <p className="mt-2 text-[11px] text-muted-foreground">
                                    {announcement.authorName} ·{" "}
                                    {formatDate(
                                        announcement.publishedAt
                                    )}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

const activityIcons: Record<
    DashboardData["recentActivity"][number]["type"],
    LucideIcon
> = {
    student: UserPlus,
    fee: CreditCard,
    exam: ClipboardList,
    homework: BookOpenCheck,
};

const activityColors: Record<
    DashboardData["recentActivity"][number]["type"],
    string
> = {
    student: "bg-blue-50 text-blue-600",
    fee: "bg-emerald-50 text-emerald-600",
    exam: "bg-violet-50 text-violet-600",
    homework: "bg-amber-50 text-amber-600",
};

export function RecentActivityPanel({
    activity,
}: {
    activity: DashboardData["recentActivity"];
}) {
    return (
        <Card className="h-full">
            <CardHeader>
                <CardTitle>Recent activity</CardTitle>
                <CardDescription>
                    Latest changes across students, fees, exams, and
                    homework.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
                {activity.length === 0 ? (
                    <EmptyPanel
                        icon={ClipboardList}
                        title="No recent activity"
                        description="Activity will appear as records are added across the school."
                    />
                ) : (
                    <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-4 before:top-2 before:w-px before:bg-border">
                        {activity.map((item) => {
                            const Icon = activityIcons[item.type];

                            return (
                                <li
                                    key={`${item.type}-${item.id}`}
                                    className="relative flex gap-3"
                                >
                                    <div
                                        className={cn(
                                            "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-card",
                                            activityColors[item.type]
                                        )}
                                    >
                                        <Icon className="size-3.5" />
                                    </div>
                                    <div className="min-w-0 flex-1 pt-0.5">
                                        <p className="text-sm font-medium">
                                            {item.title}
                                        </p>
                                        <p className="mt-0.5 break-words text-xs leading-5 text-muted-foreground">
                                            {item.description}
                                        </p>
                                        <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground/70">
                                            {formatDateTime(
                                                item.occurredAt
                                            )}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </CardContent>
        </Card>
    );
}

export function AttendanceByClassTable({
    rows,
}: {
    rows: DashboardData["attendance"]["byClass"];
}) {
    if (rows.length === 0) {
        return (
            <p className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground">
                Class-wise attendance will appear once records are
                available.
            </p>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Class</TableHead>
                        <TableHead className="text-right">
                            Present
                        </TableHead>
                        <TableHead className="text-right">Late</TableHead>
                        <TableHead className="text-right">
                            Absent
                        </TableHead>
                        <TableHead className="text-right">Rate</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.map((row) => (
                        <TableRow key={row.classId}>
                            <TableCell className="font-medium">
                                {row.className}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                                {formatNumber(row.present)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                                {formatNumber(row.late)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                                {formatNumber(row.absent)}
                            </TableCell>
                            <TableCell className="text-right">
                                <span
                                    className={cn(
                                        "inline-flex min-w-14 justify-center rounded-full px-2 py-0.5 text-xs font-medium",
                                        row.rate >= 90
                                            ? "bg-emerald-50 text-emerald-700"
                                            : row.rate >= 75
                                              ? "bg-amber-50 text-amber-700"
                                              : "bg-rose-50 text-rose-700"
                                    )}
                                >
                                    {formatPercent(row.rate)}
                                </span>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

export function RecentPaymentsPanel({
    payments,
}: {
    payments: DashboardData["fees"]["recentPayments"];
}) {
    return (
        <div>
            <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-medium">Recent payments</h3>
                <PanelLink href="/fees" label="Open fees" />
            </div>

            {payments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground">
                    No fee payments have been collected yet.
                </p>
            ) : (
                <ul className="divide-y">
                    {payments.map((payment) => (
                        <li
                            key={payment.id}
                            className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                        >
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">
                                {getInitials(payment.studentName)}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">
                                    {payment.studentName}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                    {payment.feeName} ·{" "}
                                    {formatDate(payment.paymentDate)}
                                </p>
                            </div>
                            <div className="shrink-0 text-right">
                                <p className="text-sm font-semibold tabular-nums">
                                    {formatCurrency(payment.amount)}
                                </p>
                                <StatusBadge status={payment.status} />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
