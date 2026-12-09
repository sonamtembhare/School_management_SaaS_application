import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type StatCardProps = {
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
    href: string;
    accent?: "blue" | "emerald" | "amber" | "violet" | "rose" | "slate";
};

const accentClasses = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
    rose: "bg-rose-50 text-rose-600",
    slate: "bg-slate-100 text-slate-600",
} as const;

export function StatCard({
    label,
    value,
    hint,
    icon: Icon,
    href,
    accent = "blue",
}: StatCardProps) {
    return (
        <Link href={href} className="group block h-full">
            <Card className="h-full transition duration-200 hover:-translate-y-0.5 hover:ring-foreground/20">
                <CardContent className="flex h-full flex-col">
                    <div className="flex items-start justify-between gap-3">
                        <div
                            className={cn(
                                "flex size-11 items-center justify-center rounded-xl",
                                accentClasses[accent]
                            )}
                        >
                            <Icon className="size-5" />
                        </div>
                        <ArrowUpRight className="size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
                    </div>

                    <p className="mt-4 text-sm font-medium text-muted-foreground">
                        {label}
                    </p>
                    <p className="mt-1 break-words text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                        {value}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {hint}
                    </p>
                </CardContent>
            </Card>
        </Link>
    );
}
