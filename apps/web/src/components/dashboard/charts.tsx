import {
    formatCurrency,
    formatDate,
    formatMonth,
    formatNumber,
    formatPercent,
    type DashboardData,
} from "@/lib/dashboard";
import { cn } from "@/lib/utils";

export type DonutSegment = {
    label: string;
    value: number;
    color: string;
};

type DonutChartProps = {
    segments: DonutSegment[];
    centerValue: string;
    centerLabel: string;
    ariaLabel: string;
};

export function DonutChart({
    segments,
    centerValue,
    centerLabel,
    ariaLabel,
}: DonutChartProps) {
    const total = segments.reduce(
        (sum, segment) => sum + Math.max(segment.value, 0),
        0
    );

    let cumulative = 0;

    const gradientStops = segments
        .filter((segment) => segment.value > 0)
        .map((segment) => {
            const start = cumulative;
            cumulative += (segment.value / total) * 100;

            return `${segment.color} ${start}% ${cumulative}%`;
        });

    const background =
        total > 0
            ? `conic-gradient(${gradientStops.join(", ")})`
            : "conic-gradient(#e2e8f0 0% 100%)";

    return (
        <div className="flex flex-col items-center gap-4">
            <div
                className="flex size-36 items-center justify-center rounded-full p-3 shadow-inner sm:size-40"
                style={{ background }}
                role="img"
                aria-label={ariaLabel}
            >
                <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-card">
                    <span className="text-2xl font-semibold tracking-tight">
                        {centerValue}
                    </span>
                    <span className="mt-0.5 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        {centerLabel}
                    </span>
                </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-x-4 gap-y-2">
                {segments.map((segment) => (
                    <div
                        key={segment.label}
                        className="flex items-center justify-between gap-2 text-xs"
                    >
                        <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                            <span
                                className="size-2 shrink-0 rounded-full"
                                style={{
                                    backgroundColor: segment.color,
                                }}
                            />
                            <span className="truncate">
                                {segment.label}
                            </span>
                        </span>
                        <span className="font-medium tabular-nums">
                            {formatNumber(segment.value)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function ChartEmpty({ message }: { message: string }) {
    return (
        <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-4 text-center text-xs text-muted-foreground">
            {message}
        </div>
    );
}

function weekdayLabel(value: string): string {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    return new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
    }).format(date);
}

function dayLabel(value: string): string {
    const [, , day] = value.split("-");

    return String(Number(day));
}

export function AttendanceTrendChart({
    trend,
}: {
    trend: DashboardData["attendance"]["trend"];
}) {
    const hasData = trend.some((day) => day.total > 0);

    if (!hasData) {
        return (
            <ChartEmpty message="No attendance has been recorded in this 7-day window." />
        );
    }

    const maxValue = Math.max(
        ...trend.flatMap((day) => [day.present, day.absent, day.late]),
        1
    );

    const series = [
        {
            key: "present",
            label: "Present",
            color: "bg-emerald-500",
        },
        {
            key: "late",
            label: "Late",
            color: "bg-amber-500",
        },
        {
            key: "absent",
            label: "Absent",
            color: "bg-rose-500",
        },
    ] as const;

    return (
        <div>
            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                {series.map((item) => (
                    <span
                        key={item.key}
                        className="flex items-center gap-1.5 text-xs text-muted-foreground"
                    >
                        <span
                            className={cn(
                                "size-2 rounded-full",
                                item.color
                            )}
                        />
                        {item.label}
                    </span>
                ))}
            </div>

            <div
                className="flex h-44 items-end gap-1.5 sm:gap-3"
                role="img"
                aria-label="Attendance for the last seven recorded days"
            >
                {trend.map((day) => (
                    <div
                        key={day.date}
                        className="flex min-w-0 flex-1 flex-col items-center gap-1"
                    >
                        <div className="flex h-32 w-full items-end justify-center gap-0.5 sm:gap-1">
                            {series.map((item) => {
                                const value = day[item.key];
                                const height =
                                    value > 0
                                        ? Math.max(
                                              (value / maxValue) * 100,
                                              5
                                          )
                                        : 0;

                                return (
                                    <div
                                        key={item.key}
                                        className={cn(
                                            "w-1.5 rounded-t-sm transition-all sm:w-2.5",
                                            item.color,
                                            value === 0 && "opacity-20"
                                        )}
                                        style={{
                                            height: `${height}%`,
                                            minHeight: value > 0 ? 4 : 2,
                                        }}
                                        title={`${formatDate(day.date)} · ${
                                            item.label
                                        }: ${value}`}
                                    />
                                );
                            })}
                        </div>
                        <span className="text-[10px] font-medium text-muted-foreground">
                            {weekdayLabel(day.date)}
                        </span>
                        <span className="text-[10px] text-muted-foreground/70">
                            {dayLabel(day.date)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function FeeTrendChart({
    trend,
}: {
    trend: DashboardData["fees"]["trend"];
}) {
    const hasData = trend.some((month) => month.collected > 0);

    if (!hasData) {
        return (
            <ChartEmpty message="No completed payments have been recorded in the last six months." />
        );
    }

    const maxValue = Math.max(
        ...trend.map((month) => month.collected),
        1
    );

    return (
        <div
            className="flex h-44 items-end gap-2 sm:gap-4"
            role="img"
            aria-label="Fee collection for the last six months"
        >
            {trend.map((month) => {
                const height = Math.max(
                    (month.collected / maxValue) * 100,
                    month.collected > 0 ? 5 : 0
                );

                return (
                    <div
                        key={month.month}
                        className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                    >
                        <div className="flex h-32 w-full items-end justify-center">
                            <div
                                className={cn(
                                    "w-full max-w-10 rounded-t-md bg-blue-500 transition-all",
                                    month.collected === 0 && "opacity-20"
                                )}
                                style={{
                                    height: `${height}%`,
                                    minHeight:
                                        month.collected > 0 ? 4 : 2,
                                }}
                                title={`${formatMonth(month.month)} · ${formatCurrency(
                                    month.collected
                                )} · ${month.payments} payment${
                                    month.payments === 1 ? "" : "s"
                                }`}
                            />
                        </div>
                        <span className="text-[10px] font-medium text-muted-foreground">
                            {formatMonth(month.month).split(" ")[0]}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

export function ClassStrengthChart({
    classStrength,
    hasAcademicSession,
}: {
    classStrength: DashboardData["classStrength"];
    hasAcademicSession: boolean;
}) {
    if (classStrength.length === 0) {
        return (
            <ChartEmpty message="No classes have been created yet." />
        );
    }

    return (
        <div className="space-y-4">
            {!hasAcademicSession && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                    No academic session was found. Section capacity cannot
                    be calculated.
                </p>
            )}

            <div className="max-h-[22rem] space-y-3.5 overflow-y-auto pr-1">
                {classStrength.map((item) => {
                    const fill = Math.min(item.fillRate, 100);
                    const barColor =
                        item.capacity === 0
                            ? "bg-slate-300"
                            : fill >= 90
                              ? "bg-rose-500"
                              : fill >= 70
                                ? "bg-amber-500"
                                : "bg-emerald-500";

                    return (
                        <div key={item.classId}>
                            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                                <span className="truncate font-medium">
                                    {item.className}
                                </span>
                                <span className="shrink-0 tabular-nums text-muted-foreground">
                                    {formatNumber(item.students)}
                                    {item.capacity > 0
                                        ? ` / ${formatNumber(
                                              item.capacity
                                          )}`
                                        : ""}
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-muted">
                                <div
                                    className={cn(
                                        "h-full rounded-full transition-all",
                                        barColor
                                    )}
                                    style={{ width: `${fill}%` }}
                                    title={
                                        item.capacity > 0
                                            ? `${item.className}: ${formatPercent(
                                                  item.fillRate
                                              )} filled`
                                            : `${item.className}: capacity not configured`
                                    }
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            <p className="text-[11px] text-muted-foreground">
                Green is below 70% capacity, amber is 70–89%, and rose is
                90% or above.
            </p>
        </div>
    );
}
