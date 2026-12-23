"use client";

import { useMemo, useState } from "react";

import {
    useCreateFinanceReconciliationMutation,
    useGetFinanceBankAccountsQuery,
    useGetFinanceBankTransactionsQuery,
    useGetFinanceReconciliationsQuery,
    type FinanceBankTransaction,
} from "@/lib/api";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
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
    FinanceNotice,
    FinancePageHeader,
    FinanceStatusBadge,
    formatCurrency,
    formatDate,
    formatEnum,
    getApiErrorMessage,
    getLocalDateString,
    useFinanceRole,
} from "@/components/finance/finance-ui";

export default function FinanceReconciliationsPage() {
    const { isOwner, roleReady } = useFinanceRole();

    const [bankAccountFilter, setBankAccountFilter] = useState("all");
    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(1);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [bankAccountId, setBankAccountId] = useState("");
    const [statementDate, setStatementDate] = useState(getLocalDateString());
    const [statementBalance, setStatementBalance] = useState("");
    const [notes, setNotes] = useState("");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const { data, isLoading } = useGetFinanceReconciliationsQuery({
        page,
        limit: 25,
        bankAccountId:
            bankAccountFilter === "all" ? undefined : bankAccountFilter,
        status: status === "all" ? undefined : status,
    });

    const { data: bankData } = useGetFinanceBankAccountsQuery({
        page: 1,
        limit: 100,
        isActive: "true",
    });

    const { data: transactionData } = useGetFinanceBankTransactionsQuery(
        {
            page: 1,
            limit: 200,
            bankAccountId: bankAccountId || undefined,
            isReconciled: "false",
        },
        { skip: !bankAccountId }
    );

    const [createReconciliation, createState] =
        useCreateFinanceReconciliationMutation();

    const reconciliations = data?.data.items ?? [];
    const pagination = data?.data.pagination;
    const bankAccounts = bankData?.data.items ?? [];

    const availableTransactions = useMemo(() => {
        const rows = transactionData?.data.items ?? [];

        if (!statementDate) {
            return rows;
        }

        return rows.filter(
            (transaction) => transaction.transactionDate <= statementDate
        );
    }, [transactionData, statementDate]);

    const openDialog = () => {
        setBankAccountId("");
        setStatementDate(getLocalDateString());
        setStatementBalance("");
        setNotes("");
        setSelectedIds([]);
        setError("");
        setDialogOpen(true);
    };

    const toggleTransaction = (transaction: FinanceBankTransaction) => {
        setSelectedIds((previous) =>
            previous.includes(transaction.id)
                ? previous.filter((id) => id !== transaction.id)
                : [...previous, transaction.id]
        );
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");

        if (!bankAccountId) {
            setError("Select a bank account.");
            return;
        }

        try {
            const result = await createReconciliation({
                bankAccountId,
                statementDate,
                statementBalance,
                transactionIds:
                    selectedIds.length > 0 ? selectedIds : undefined,
                notes: notes.trim() || undefined,
            }).unwrap();

            setNotice(
                result.data.reconciliation.status === "RECONCILED"
                    ? "Reconciliation completed and matched to the bank statement."
                    : "Reconciliation opened. The statement balance does not match the book balance yet."
            );
            setDialogOpen(false);
        } catch (submitError) {
            setError(
                getApiErrorMessage(
                    submitError,
                    "Failed to reconcile the bank account."
                )
            );
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Bank Reconciliation"
                description="Compare statement balances with the book balance and match transactions once."
                actions={
                    roleReady && isOwner ? (
                        <Button onClick={openDialog}>
                            New Reconciliation
                        </Button>
                    ) : undefined
                }
            />

            {notice && (
                <FinanceNotice tone="success" onDismiss={() => setNotice("")}>
                    {notice}
                </FinanceNotice>
            )}
            {error && (
                <FinanceNotice tone="error" onDismiss={() => setError("")}>
                    {error}
                </FinanceNotice>
            )}

            <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
                <div className="w-64">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Bank Account
                    </Label>
                    <Select
                        value={bankAccountFilter}
                        onValueChange={(value) => {
                            setBankAccountFilter(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All accounts</SelectItem>
                            {bankAccounts.map((account) => (
                                <SelectItem
                                    key={account.id}
                                    value={account.id}
                                >
                                    {account.bankName} · ••••
                                    {account.accountNumberLast4}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="w-44">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Status
                    </Label>
                    <Select
                        value={status}
                        onValueChange={(value) => {
                            setStatus(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="OPEN">Open</SelectItem>
                            <SelectItem value="RECONCILED">Reconciled</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {isLoading ? (
                <div className="h-64 animate-pulse rounded-xl border bg-white" />
            ) : reconciliations.length === 0 ? (
                <EmptyState message="No bank reconciliations yet." />
            ) : (
                <div className="overflow-hidden rounded-xl border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Statement Date</TableHead>
                                <TableHead>Bank</TableHead>
                                <TableHead>Statement Balance</TableHead>
                                <TableHead>Book Balance</TableHead>
                                <TableHead>Difference</TableHead>
                                <TableHead>Matched</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reconciliations.map((reconciliation) => (
                                <TableRow key={reconciliation.id}>
                                    <TableCell>
                                        {formatDate(
                                            reconciliation.statementDate
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-medium">
                                            {reconciliation.bankName ?? "-"}
                                        </div>
                                        <div className="font-mono text-xs text-slate-500">
                                            ••••
                                            {reconciliation.accountNumberLast4}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        ₹
                                        {formatCurrency(
                                            reconciliation.statementBalance
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        ₹
                                        {formatCurrency(
                                            reconciliation.bookBalance
                                        )}
                                    </TableCell>
                                    <TableCell
                                        className={
                                            Number(reconciliation.difference) ===
                                            0
                                                ? "text-slate-700"
                                                : "font-medium text-amber-600"
                                        }
                                    >
                                        ₹
                                        {formatCurrency(
                                            reconciliation.difference
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {reconciliation.transactionCount ?? 0}
                                    </TableCell>
                                    <TableCell>
                                        <FinanceStatusBadge
                                            value={reconciliation.status}
                                        />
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
                        {pagination.total} reconciliations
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

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>New Reconciliation</DialogTitle>
                        <DialogDescription>
                            A bank account and statement date can be
                            reconciled only once. Already reconciled
                            transactions cannot be matched again.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Bank Account</Label>
                                <Select
                                    value={bankAccountId}
                                    onValueChange={(value) => {
                                        setBankAccountId(value);
                                        setSelectedIds([]);
                                    }}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select bank account" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {bankAccounts.map((account) => (
                                            <SelectItem
                                                key={account.id}
                                                value={account.id}
                                            >
                                                {account.bankName} · ••••
                                                {account.accountNumberLast4}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Statement Date</Label>
                                <Input
                                    type="date"
                                    value={statementDate}
                                    onChange={(event) => {
                                        setStatementDate(event.target.value);
                                        setSelectedIds([]);
                                    }}
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Statement Balance</Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={statementBalance}
                                    onChange={(event) =>
                                        setStatementBalance(event.target.value)
                                    }
                                    required
                                />
                            </div>
                            <div>
                                <Label>Notes</Label>
                                <Input
                                    value={notes}
                                    onChange={(event) =>
                                        setNotes(event.target.value)
                                    }
                                />
                            </div>
                        </div>

                        {bankAccountId && (
                            <div className="rounded-lg border">
                                <div className="flex items-center justify-between border-b px-4 py-3">
                                    <p className="text-sm font-medium">
                                        Unreconciled Transactions
                                    </p>
                                    <span className="text-xs text-slate-500">
                                        {selectedIds.length} selected
                                    </span>
                                </div>
                                <div className="max-h-64 overflow-y-auto divide-y">
                                    {availableTransactions.length === 0 ? (
                                        <p className="px-4 py-6 text-center text-sm text-slate-500">
                                            No unreconciled transactions on or
                                            before this statement date.
                                        </p>
                                    ) : (
                                        availableTransactions.map(
                                            (transaction) => (
                                                <label
                                                    key={transaction.id}
                                                    className="flex cursor-pointer items-center gap-3 px-4 py-2 text-sm hover:bg-slate-50"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedIds.includes(
                                                            transaction.id
                                                        )}
                                                        onChange={() =>
                                                            toggleTransaction(
                                                                transaction
                                                            )
                                                        }
                                                    />
                                                    <span className="w-24 shrink-0 text-xs text-slate-500">
                                                        {formatDate(
                                                            transaction.transactionDate
                                                        )}
                                                    </span>
                                                    <span className="w-24 shrink-0">
                                                        {formatEnum(
                                                            transaction.type
                                                        )}
                                                    </span>
                                                    <span className="flex-1 truncate text-slate-600">
                                                        {transaction.description ||
                                                            transaction.reference ||
                                                            "-"}
                                                    </span>
                                                    <span className="font-medium">
                                                        ₹
                                                        {formatCurrency(
                                                            transaction.amount
                                                        )}
                                                    </span>
                                                </label>
                                            )
                                        )
                                    )}
                                </div>
                            </div>
                        )}

                        {error && (
                            <p className="text-sm text-red-600">{error}</p>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDialogOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createState.isLoading}
                            >
                                Save Reconciliation
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
