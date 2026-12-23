"use client";

import { useState } from "react";

import {
    useGetFinanceSummaryQuery,
    useGetFinanceTrialBalanceQuery,
} from "@/lib/api";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    EmptyState,
    FinancePageHeader,
    FinanceStat,
    FinanceStatusBadge,
    formatCurrency,
} from "@/components/finance/finance-ui";

export default function FinanceReportsPage() {
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [applied, setApplied] = useState<{
        fromDate?: string;
        toDate?: string;
    }>({});

    const { data: summaryData, isLoading: summaryLoading } =
        useGetFinanceSummaryQuery(applied);
    const { data: trialData, isLoading: trialLoading } =
        useGetFinanceTrialBalanceQuery(applied);

    const summary = summaryData?.data;
    const trial = trialData?.data;

    const applyPeriod = () => {
        setApplied({
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
        });
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Finance Reports"
                description="Period summary and trial balance derived from posted journals."
            />

            <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
                <div>
                    <Label className="mb-1 block text-xs text-slate-500">
                        From
                    </Label>
                    <Input
                        type="date"
                        value={fromDate}
                        onChange={(event) => setFromDate(event.target.value)}
                    />
                </div>
                <div>
                    <Label className="mb-1 block text-xs text-slate-500">
                        To
                    </Label>
                    <Input
                        type="date"
                        value={toDate}
                        onChange={(event) => setToDate(event.target.value)}
                    />
                </div>
                <Button onClick={applyPeriod}>Apply</Button>
                <Button
                    variant="outline"
                    onClick={() => {
                        setFromDate("");
                        setToDate("");
                        setApplied({});
                    }}
                >
                    Clear
                </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <FinanceStat
                    label="Income"
                    value={`₹${formatCurrency(summary?.totals.income ?? 0)}`}
                    hint={`${summary?.totals.incomeCount ?? 0} entries`}
                    tone="positive"
                />
                <FinanceStat
                    label="Expenses"
                    value={`₹${formatCurrency(summary?.totals.expenses ?? 0)}`}
                    hint={`${summary?.totals.expenseCount ?? 0} posted entries`}
                    tone="negative"
                />
                <FinanceStat
                    label="Net"
                    value={`₹${formatCurrency(summary?.totals.net ?? 0)}`}
                    hint="Income minus expenses"
                />
                <FinanceStat
                    label="Pending Approval"
                    value={`₹${formatCurrency(
                        summary?.totals.pendingExpenses ?? 0
                    )}`}
                    hint={`${summary?.totals.pendingExpenseCount ?? 0} expenses`}
                    tone="warning"
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border bg-white">
                    <div className="border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Income by Category
                        </h2>
                    </div>
                    {summaryLoading ? (
                        <div className="h-32 animate-pulse" />
                    ) : (summary?.incomeByCategory ?? []).length === 0 ? (
                        <p className="px-5 py-8 text-center text-sm text-slate-500">
                            No income in this period.
                        </p>
                    ) : (
                        <div className="divide-y">
                            {summary?.incomeByCategory.map((row) => (
                                <div
                                    key={row.categoryId}
                                    className="flex items-center justify-between px-5 py-3 text-sm"
                                >
                                    <span>{row.categoryName}</span>
                                    <span className="font-medium">
                                        ₹{formatCurrency(row.total)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="rounded-xl border bg-white">
                    <div className="border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Expenses by Category
                        </h2>
                    </div>
                    {summaryLoading ? (
                        <div className="h-32 animate-pulse" />
                    ) : (summary?.expenseByCategory ?? []).length === 0 ? (
                        <p className="px-5 py-8 text-center text-sm text-slate-500">
                            No expenses in this period.
                        </p>
                    ) : (
                        <div className="divide-y">
                            {summary?.expenseByCategory.map((row) => (
                                <div
                                    key={row.categoryId}
                                    className="flex items-center justify-between px-5 py-3 text-sm"
                                >
                                    <span>{row.categoryName}</span>
                                    <span className="font-medium">
                                        ₹{formatCurrency(row.total)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            <section className="rounded-xl border bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
                    <h2 className="text-base font-semibold text-slate-900">
                        Trial Balance
                    </h2>
                    {trial && (
                        <span
                            className={
                                trial.totals.balanced
                                    ? "text-sm font-medium text-emerald-600"
                                    : "text-sm font-medium text-red-600"
                            }
                        >
                            {trial.totals.balanced
                                ? "Balanced"
                                : "Out of balance"}
                        </span>
                    )}
                </div>

                {trialLoading ? (
                    <div className="h-64 animate-pulse" />
                ) : !trial || trial.accounts.length === 0 ? (
                    <div className="p-5">
                        <EmptyState message="No posted journal lines in this period." />
                    </div>
                ) : (
                    <>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Code</TableHead>
                                    <TableHead>Account</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead className="text-right">
                                        Debit
                                    </TableHead>
                                    <TableHead className="text-right">
                                        Credit
                                    </TableHead>
                                    <TableHead className="text-right">
                                        Net
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {trial.accounts.map((account) => (
                                    <TableRow key={account.accountId}>
                                        <TableCell className="font-mono text-xs">
                                            {account.code}
                                        </TableCell>
                                        <TableCell>{account.name}</TableCell>
                                        <TableCell>{account.type}</TableCell>
                                        <TableCell className="text-right">
                                            ₹{formatCurrency(account.debit)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            ₹{formatCurrency(account.credit)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            ₹{formatCurrency(account.net)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                <TableRow className="bg-slate-50 font-semibold">
                                    <TableCell colSpan={3}>Total</TableCell>
                                    <TableCell className="text-right">
                                        ₹
                                        {formatCurrency(trial.totals.debit)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        ₹
                                        {formatCurrency(trial.totals.credit)}
                                    </TableCell>
                                    <TableCell />
                                </TableRow>
                            </TableBody>
                        </Table>
                    </>
                )}
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border bg-white">
                    <div className="border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Monthly Trend
                        </h2>
                    </div>
                    {(summary?.monthlyTrend ?? []).length === 0 ? (
                        <p className="px-5 py-8 text-center text-sm text-slate-500">
                            No monthly data in this period.
                        </p>
                    ) : (
                        <div className="divide-y">
                            {summary?.monthlyTrend.map((row) => (
                                <div
                                    key={row.month}
                                    className="flex items-center justify-between px-5 py-3 text-sm"
                                >
                                    <span>{row.month}</span>
                                    <span className="flex gap-4">
                                        <span className="text-emerald-600">
                                            ₹{formatCurrency(row.income)}
                                        </span>
                                        <span className="text-red-600">
                                            ₹{formatCurrency(row.expense)}
                                        </span>
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="rounded-xl border bg-white">
                    <div className="border-b px-5 py-4">
                        <h2 className="text-base font-semibold text-slate-900">
                            Account Balances
                        </h2>
                    </div>
                    {(summary?.accountBalances ?? []).length === 0 ? (
                        <p className="px-5 py-8 text-center text-sm text-slate-500">
                            No ledger accounts yet.
                        </p>
                    ) : (
                        <div className="max-h-80 divide-y overflow-y-auto">
                            {summary?.accountBalances.map((account) => (
                                <div
                                    key={account.id}
                                    className="flex items-center justify-between px-5 py-3 text-sm"
                                >
                                    <div>
                                        <p className="font-medium text-slate-800">
                                            {account.name}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {account.code} · {account.type}
                                        </p>
                                    </div>
                                    <span className="font-medium">
                                        ₹{formatCurrency(account.balance)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            <section className="rounded-xl border bg-white">
                <div className="border-b px-5 py-4">
                    <h2 className="text-base font-semibold text-slate-900">
                        Bank Balances
                    </h2>
                </div>
                {(summary?.bankAccounts ?? []).length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-slate-500">
                        No bank accounts added yet.
                    </p>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Bank</TableHead>
                                <TableHead>Account</TableHead>
                                <TableHead>IFSC</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Book Balance
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {summary?.bankAccounts.map((account) => (
                                <TableRow key={account.id}>
                                    <TableCell className="font-medium">
                                        {account.bankName}
                                    </TableCell>
                                    <TableCell>
                                        {account.accountName}
                                        <span className="ml-1 font-mono text-xs text-slate-500">
                                            ••••{account.accountNumberLast4}
                                        </span>
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">
                                        {account.ifsc || "-"}
                                    </TableCell>
                                    <TableCell>
                                        <FinanceStatusBadge
                                            kind="active"
                                            value={
                                                account.isActive
                                                    ? "ACTIVE"
                                                    : "INACTIVE"
                                            }
                                        />
                                    </TableCell>
                                    <TableCell className="text-right font-medium">
                                        ₹
                                        {formatCurrency(account.bookBalance)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </section>
        </div>
    );
}
