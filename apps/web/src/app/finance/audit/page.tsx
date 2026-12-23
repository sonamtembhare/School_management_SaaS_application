"use client";

import { useState } from "react";

import { useGetFinanceAuditLogQuery } from "@/lib/api";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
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
    formatEnum,
    useFinanceRole,
} from "@/components/finance/finance-ui";

const resources = [
    "finance_account",
    "finance_category",
    "finance_income",
    "finance_expense",
    "finance_journal",
    "finance_bank_account",
    "finance_bank_transaction",
    "finance_bank_reconciliation",
    "finance_fee_collection",
    "finance_defaults",
];

export default function FinanceAuditPage() {
    const { isOwner, roleReady } = useFinanceRole();

    const [resource, setResource] = useState("all");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [page, setPage] = useState(1);

    const { data, isLoading } = useGetFinanceAuditLogQuery(
        {
            page,
            limit: 25,
            resource: resource === "all" ? undefined : resource,
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
        },
        { skip: !roleReady || !isOwner }
    );

    if (roleReady && !isOwner) {
        return (
            <div className="p-4 sm:p-6 lg:p-8">
                <FinancePageHeader
                    title="Finance Audit Log"
                    description="Audit history is restricted to the school owner."
                />
                <div className="mt-6">
                    <EmptyState message="You do not have permission to view the Finance audit log." />
                </div>
            </div>
        );
    }

    const entries = data?.data.items ?? [];
    const pagination = data?.data.pagination;

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Finance Audit Log"
                description="Read-only history of Finance changes, approvals, postings and reversals."
            />

            <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
                <div className="w-64">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Resource
                    </Label>
                    <Select
                        value={resource}
                        onValueChange={(value) => {
                            setResource(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All resources</SelectItem>
                            {resources.map((item) => (
                                <SelectItem key={item} value={item}>
                                    {formatEnum(item.replace("finance_", ""))}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label className="mb-1 block text-xs text-slate-500">
                        From
                    </Label>
                    <Input
                        type="date"
                        value={fromDate}
                        onChange={(event) => {
                            setFromDate(event.target.value);
                            setPage(1);
                        }}
                    />
                </div>
                <div>
                    <Label className="mb-1 block text-xs text-slate-500">
                        To
                    </Label>
                    <Input
                        type="date"
                        value={toDate}
                        onChange={(event) => {
                            setToDate(event.target.value);
                            setPage(1);
                        }}
                    />
                </div>
            </div>

            {isLoading ? (
                <div className="h-64 animate-pulse rounded-xl border bg-white" />
            ) : entries.length === 0 ? (
                <EmptyState message="No audit entries found." />
            ) : (
                <div className="overflow-hidden rounded-xl border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Time</TableHead>
                                <TableHead>Action</TableHead>
                                <TableHead>Resource</TableHead>
                                <TableHead>User</TableHead>
                                <TableHead>Details</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {entries.map((entry) => (
                                <TableRow key={entry.id}>
                                    <TableCell className="whitespace-nowrap text-xs text-slate-500">
                                        {new Date(
                                            entry.createdAt
                                        ).toLocaleString("en-IN")}
                                    </TableCell>
                                    <TableCell>
                                        <span className="font-medium">
                                            {formatEnum(entry.action)}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-sm">
                                        {formatEnum(entry.resource)}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-slate-500">
                                        {entry.userId
                                            ? entry.userId.slice(0, 8)
                                            : "system"}
                                    </TableCell>
                                    <TableCell className="max-w-[420px]">
                                        <pre className="max-h-24 overflow-auto rounded bg-slate-50 p-2 text-[11px] text-slate-600">
                                            {JSON.stringify(
                                                entry.newValues ??
                                                    entry.oldValues ??
                                                    {},
                                                null,
                                                2
                                            )}
                                        </pre>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}

            {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between text-sm text-slate-500">
                    <span>
                        Page {pagination.page} of {pagination.totalPages} ·{" "}
                        {pagination.total} entries
                    </span>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page <= 1}
                            onClick={() => setPage((value) => value - 1)}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page >= pagination.totalPages}
                            onClick={() => setPage((value) => value + 1)}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
