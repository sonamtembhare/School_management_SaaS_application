"use client";

import { useState } from "react";
import Link from "next/link";

import {
    useGetFinanceSummaryQuery,
    useSetupFinanceMutation,
} from "@/lib/api";

import { Button } from "@/components/ui/button";
import {
    FinanceNotice,
    FinancePageHeader,
    FinanceStat,
    FinanceStatusBadge,
    formatCurrency,
    formatDate,
    getApiErrorMessage,
    useFinanceRole,
} from "@/components/finance/finance-ui";

export default function FinanceOverviewPage() {
    const { isOwner, roleReady } = useFinanceRole();
    const [setupError, setSetupError] = useState("");
    const [setupNotice, setSetupNotice] = useState("");

    const { data, isLoading, isFetching, refetch } =
        useGetFinanceSummaryQuery();
    const [setupFinance, setupState] = useSetupFinanceMutation();

    const summary = data?.data;

    const handleSetup = async () => {
        setSetupError("");
        setSetupNotice("");

        try {
            await setupFinance().unwrap();
            setSetupNotice(
                "Default chart of accounts and categories are ready."
            );
            refetch();
        } catch (error) {
            setSetupError(
                getApiErrorMessage(
                    error,
                    "Failed to initialize Finance setup."
                )
            );
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Finance Overview"
                description="Income, expenses, approvals and bank position at a glance."
                actions={
                    roleReady && isOwner ? (
                        <Button
                            variant="outline"
                            onClick={handleSetup}
                            disabled={setupState.isLoading}
                        >
                            {setupState.isLoading
                                ? "Preparing..."
                                : "Initialize Finance Setup"}
                        </Button>
                    ) : undefined
                }
            />

            {setupNotice && (
                <FinanceNotice
                    tone="success"
                    onDismiss={() => setSetupNotice("")}
                >
                    {setupNotice}
                </FinanceNotice>
            )}

            {setupError && (
                <FinanceNotice
                    tone="error"
                    onDismiss={() => setSetupError("")}
                >
                    {setupError}
                </FinanceNotice>
            )}

            {isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-28 animate-pulse rounded-xl border bg-white"
                        />
                    ))}
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <FinanceStat
                        label="Total Income"
                        value={`₹${formatCurrency(
                            summary?.totals.income ?? 0
                        )}`}
                        hint={`${summary?.totals.incomeCount ?? 0} posted entries`}
                        tone="positive"
                    />
                    <FinanceStat
                        label="Total Expenses"
                        value={`₹${formatCurrency(
                            summary?.totals.expenses ?? 0
                        )}`}
                        hint={`${summary?.totals.expenseCount ?? 0} posted entries`}
                        tone="negative"
                    />
                    <FinanceStat
                        label="Net Position"
                        value={`₹${formatCurrency(summary?.totals.net ?? 0)}`}
                        hint="Income minus posted expenses"
                    />
                    <FinanceStat
                        label="Pending Expenses"
                        value={`₹${formatCurrency(
                            summary?.totals.pendingExpenses ?? 0
                        )}`}
                        hint={`${summary?.totals.pendingExpenseCount ?? 0} awaiting approval`}
                        tone="warning"
                    />
                </div>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border bg-white">
                    <div className="flex items-center justify-between border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Income by Category
                        </h2>
                        <Link
                            href="/finance/income"
                            className="text-sm font-medium text-primary hover:underline"
                        >
                            View income
                        </Link>
                    </div>
                    <div className="divide-y">
                        {(summary?.incomeByCategory ?? []).length === 0 ? (
                            <p className="px-5 py-8 text-center text-sm text-slate-500">
                                No income recorded yet.
                            </p>
                        ) : (
                            summary?.incomeByCategory.map((row) => (
                                <div
                                    key={row.categoryId}
                                    className="flex items-center justify-between px-5 py-3 text-sm"
                                >
                                    <span className="text-slate-700">
                                        {row.categoryName}
                                    </span>
                                    <span className="font-medium text-slate-900">
                                        ₹{formatCurrency(row.total)}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                <section className="rounded-xl border bg-white">
                    <div className="flex items-center justify-between border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Expenses by Category
                        </h2>
                        <Link
                            href="/finance/expenses"
                            className="text-sm font-medium text-primary hover:underline"
                        >
                            View expenses
                        </Link>
                    </div>
                    <div className="divide-y">
                        {(summary?.expenseByCategory ?? []).length === 0 ? (
                            <p className="px-5 py-8 text-center text-sm text-slate-500">
                                No posted expenses yet.
                            </p>
                        ) : (
                            summary?.expenseByCategory.map((row) => (
                                <div
                                    key={row.categoryId}
                                    className="flex items-center justify-between px-5 py-3 text-sm"
                                >
                                    <span className="text-slate-700">
                                        {row.categoryName}
                                    </span>
                                    <span className="font-medium text-slate-900">
                                        ₹{formatCurrency(row.total)}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border bg-white">
                    <div className="border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Bank Position
                        </h2>
                    </div>
                    <div className="divide-y">
                        {(summary?.bankAccounts ?? []).length === 0 ? (
                            <p className="px-5 py-8 text-center text-sm text-slate-500">
                                No bank accounts added yet.
                            </p>
                        ) : (
                            summary?.bankAccounts.map((account) => (
                                <div
                                    key={account.id}
                                    className="flex items-center justify-between gap-4 px-5 py-3"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-slate-800">
                                            {account.bankName}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {account.accountName} · ••••
                                            {account.accountNumberLast4}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-semibold text-slate-900">
                                            ₹
                                            {formatCurrency(
                                                account.bookBalance
                                            )}
                                        </p>
                                        {!account.isActive && (
                                            <p className="text-xs text-slate-400">
                                                Inactive
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                <section className="rounded-xl border bg-white">
                    <div className="border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Monthly Trend
                        </h2>
                    </div>
                    <div className="divide-y">
                        {(summary?.monthlyTrend ?? []).length === 0 ? (
                            <p className="px-5 py-8 text-center text-sm text-slate-500">
                                Post income or expenses to see trends.
                            </p>
                        ) : (
                            summary?.monthlyTrend.map((row) => (
                                <div
                                    key={row.month}
                                    className="flex items-center justify-between px-5 py-3 text-sm"
                                >
                                    <span className="text-slate-600">
                                        {row.month}
                                    </span>
                                    <span className="flex gap-4">
                                        <span className="text-emerald-600">
                                            ₹{formatCurrency(row.income)}
                                        </span>
                                        <span className="text-red-600">
                                            ₹{formatCurrency(row.expense)}
                                        </span>
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border bg-white">
                    <div className="border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Recent Income
                        </h2>
                    </div>
                    <div className="divide-y">
                        {(summary?.recentIncome ?? []).length === 0 ? (
                            <p className="px-5 py-8 text-center text-sm text-slate-500">
                                No income recorded yet.
                            </p>
                        ) : (
                            summary?.recentIncome.map((row) => (
                                <div
                                    key={row.id}
                                    className="flex items-center justify-between gap-4 px-5 py-3"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-slate-800">
                                            {row.categoryName}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {formatDate(row.incomeDate)}
                                            {row.referenceNumber
                                                ? ` · ${row.referenceNumber}`
                                                : ""}
                                        </p>
                                    </div>
                                    <span className="text-sm font-semibold text-emerald-600">
                                        ₹{formatCurrency(row.amount)}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                <section className="rounded-xl border bg-white">
                    <div className="border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Recent Expenses
                        </h2>
                    </div>
                    <div className="divide-y">
                        {(summary?.recentExpenses ?? []).length === 0 ? (
                            <p className="px-5 py-8 text-center text-sm text-slate-500">
                                No expenses submitted yet.
                            </p>
                        ) : (
                            summary?.recentExpenses.map((row) => (
                                <div
                                    key={row.id}
                                    className="flex items-center justify-between gap-4 px-5 py-3"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-slate-800">
                                            {row.categoryName}
                                        </p>
                                        <p className="flex items-center gap-2 text-xs text-slate-500">
                                            {formatDate(row.expenseDate)}
                                            <FinanceStatusBadge
                                                kind="approval"
                                                value={row.approvalStatus}
                                            />
                                        </p>
                                    </div>
                                    <span className="text-sm font-semibold text-slate-900">
                                        ₹{formatCurrency(row.amount)}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>

            {isFetching && !isLoading && (
                <p className="text-xs text-slate-400">Refreshing…</p>
            )}
        </div>
    );
}
