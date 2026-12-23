"use client";

import { useEffect, useState, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function getApiErrorMessage(
    error: unknown,
    fallback: string
): string {
    if (typeof error !== "object" || error === null || !("data" in error)) {
        return fallback;
    }

    const data = (error as { data?: unknown }).data;

    if (typeof data !== "object" || data === null || !("message" in data)) {
        return fallback;
    }

    const message = (data as { message?: unknown }).message;

    return typeof message === "string" && message.trim()
        ? message
        : fallback;
}

export function formatCurrency(value: number | string): string {
    return Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export function formatDate(value?: string | null): string {
    if (!value) {
        return "-";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

export function formatEnum(value?: string | null): string {
    if (!value) {
        return "-";
    }

    return value
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function getLocalDateString(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export function useFinanceRole() {
    const [role, setRole] = useState<string | null>(null);
    const [roleReady, setRoleReady] = useState(false);

    useEffect(() => {
        setRole(localStorage.getItem("userRole"));
        setRoleReady(true);
    }, []);

    return {
        role,
        roleReady,
        isOwner: role === "SCHOOL_OWNER",
        isAccountant: role === "ACCOUNTANT",
    };
}

export function FinancePageHeader({
    title,
    description,
    actions,
}: {
    title: string;
    description: string;
    actions?: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
                <h1 className="text-2xl font-semibold text-slate-900">
                    {title}
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                    {description}
                </p>
            </div>
            {actions && (
                <div className="flex flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}

export function FinanceStat({
    label,
    value,
    hint,
    tone = "default",
}: {
    label: string;
    value: string;
    hint?: string;
    tone?: "default" | "positive" | "warning" | "negative";
}) {
    const toneClass =
        tone === "positive"
            ? "text-emerald-600"
            : tone === "warning"
              ? "text-amber-600"
              : tone === "negative"
                ? "text-red-600"
                : "text-slate-900";

    return (
        <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className={cn("mt-2 text-2xl font-semibold", toneClass)}>
                {value}
            </p>
            {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
    );
}

export function FinanceNotice({
    tone,
    children,
    onDismiss,
}: {
    tone: "success" | "error";
    children: ReactNode;
    onDismiss?: () => void;
}) {
    return (
        <div
            className={cn(
                "flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm",
                tone === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-red-200 bg-red-50 text-red-700"
            )}
        >
            <span>{children}</span>
            {onDismiss && (
                <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={onDismiss}
                >
                    Dismiss
                </Button>
            )}
        </div>
    );
}

export function FinanceStatusBadge({
    value,
    kind = "status",
}: {
    value?: string | null;
    kind?: "status" | "approval" | "active";
}) {
    const normalized = String(value ?? "").toUpperCase();

    let className = "bg-slate-100 text-slate-700";

    if (kind === "active") {
        className =
            normalized === "ACTIVE" || normalized === "TRUE"
                ? "bg-emerald-100 text-emerald-700"
                : "bg-slate-100 text-slate-600";
    } else if (kind === "approval") {
        if (normalized === "APPROVED") {
            className = "bg-emerald-100 text-emerald-700";
        } else if (normalized === "REJECTED") {
            className = "bg-red-100 text-red-700";
        } else if (normalized === "PENDING") {
            className = "bg-amber-100 text-amber-700";
        }
    } else if (normalized === "POSTED") {
        className = "bg-emerald-100 text-emerald-700";
    } else if (normalized === "REVERSED") {
        className = "bg-slate-200 text-slate-700";
    } else if (normalized === "DRAFT" || normalized === "OPEN") {
        className = "bg-amber-100 text-amber-700";
    } else if (normalized === "RECONCILED") {
        className = "bg-emerald-100 text-emerald-700";
    } else if (normalized === "REJECTED") {
        className = "bg-red-100 text-red-700";
    }

    return (
        <Badge variant="secondary" className={cn(className)}>
            {formatEnum(value || "Unknown")}
        </Badge>
    );
}

export function EmptyState({ message }: { message: string }) {
    return (
        <div className="rounded-xl border border-dashed bg-white p-10 text-center text-sm text-slate-500">
            {message}
        </div>
    );
}
