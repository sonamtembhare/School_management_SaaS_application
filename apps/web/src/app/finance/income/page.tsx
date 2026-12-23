"use client";

import { useState } from "react";

import {
    useCreateFinanceIncomeMutation,
    useGetFinanceBankAccountsQuery,
    useGetFinanceCategoriesQuery,
    useGetFinanceIncomeQuery,
    useReverseFinanceIncomeMutation,
    useUpdateFinanceIncomeMutation,
    type FinanceIncome,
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

const paymentModes = ["CASH", "BANK", "UPI", "CHEQUE", "CARD", "OTHER"];

export default function FinanceIncomePage() {
    const { isOwner, roleReady } = useFinanceRole();

    const [search, setSearch] = useState("");
    const [paymentMode, setPaymentMode] = useState("all");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [page, setPage] = useState(1);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<FinanceIncome | null>(null);
    const [categoryId, setCategoryId] = useState("");
    const [amount, setAmount] = useState("");
    const [incomeDate, setIncomeDate] = useState(getLocalDateString());
    const [mode, setMode] = useState("CASH");
    const [bankAccountId, setBankAccountId] = useState("");
    const [referenceNumber, setReferenceNumber] = useState("");
    const [description, setDescription] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const { data, isLoading } = useGetFinanceIncomeQuery({
        page,
        limit: 25,
        search: search.trim() || undefined,
        paymentMode: paymentMode === "all" ? undefined : paymentMode,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
    });

    const { data: categoryData } = useGetFinanceCategoriesQuery({
        page: 1,
        limit: 100,
        kind: "INCOME",
        isActive: "true",
    });
    const { data: bankData } = useGetFinanceBankAccountsQuery({
        page: 1,
        limit: 100,
        isActive: "true",
    });

    const [createIncome, createState] = useCreateFinanceIncomeMutation();
    const [updateIncome, updateState] = useUpdateFinanceIncomeMutation();
    const [reverseIncome] = useReverseFinanceIncomeMutation();

    const entries = data?.data.items ?? [];
    const pagination = data?.data.pagination;
    const categories = categoryData?.data.items ?? [];
    const bankAccounts = bankData?.data.items ?? [];

    const openDialog = () => {
        setEditing(null);
        setCategoryId("");
        setAmount("");
        setIncomeDate(getLocalDateString());
        setMode("CASH");
        setBankAccountId("");
        setReferenceNumber("");
        setDescription("");
        setError("");
        setDialogOpen(true);
    };

    const openEdit = (entry: FinanceIncome) => {
        setEditing(entry);
        setCategoryId(entry.categoryId);
        setAmount(entry.amount);
        setIncomeDate(entry.incomeDate);
        setMode(entry.paymentMode);
        setBankAccountId(entry.bankAccountId ?? "");
        setReferenceNumber(entry.referenceNumber ?? "");
        setDescription(entry.description ?? "");
        setError("");
        setDialogOpen(true);
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");

        if (editing) {
            try {
                await updateIncome({
                    id: editing.id,
                    body: {
                        referenceNumber:
                            referenceNumber.trim() || null,
                        description: description.trim() || null,
                    },
                }).unwrap();

                setNotice("Income reference and description updated.");
                setDialogOpen(false);
            } catch (submitError) {
                setError(
                    getApiErrorMessage(
                        submitError,
                        "Failed to update income."
                    )
                );
            }

            return;
        }

        if (!categoryId) {
            setError("Select an income category.");
            return;
        }

        if (mode === "CASH" && bankAccountId) {
            setError("Cash income cannot be linked to a bank account.");
            return;
        }

        try {
            await createIncome({
                categoryId,
                amount,
                incomeDate,
                paymentMode: mode,
                bankAccountId:
                    mode === "CASH" ? null : bankAccountId || null,
                referenceNumber: referenceNumber.trim() || undefined,
                description: description.trim() || undefined,
            }).unwrap();

            setNotice("Income recorded and posted to the ledger.");
            setDialogOpen(false);
        } catch (submitError) {
            setError(
                getApiErrorMessage(
                    submitError,
                    "Failed to record income."
                )
            );
        }
    };

    const handleReverse = async (entry: FinanceIncome) => {
        if (
            !window.confirm(
                `Reverse income of ₹${formatCurrency(entry.amount)}? A reversal journal will be posted.`
            )
        ) {
            return;
        }

        setError("");
        setNotice("");

        try {
            await reverseIncome({ id: entry.id }).unwrap();
            setNotice("Income reversed and reversal journal posted.");
        } catch (reverseError) {
            setError(
                getApiErrorMessage(
                    reverseError,
                    "Failed to reverse income."
                )
            );
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Income"
                description="Record income and post balanced receipt journals automatically."
                actions={
                    roleReady ? (
                        <Button onClick={openDialog}>Record Income</Button>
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
                <div className="min-w-[180px] flex-1">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Search
                    </Label>
                    <Input
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                        placeholder="Reference or description"
                    />
                </div>
                <div className="w-40">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Payment Mode
                    </Label>
                    <Select
                        value={paymentMode}
                        onValueChange={(value) => {
                            setPaymentMode(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            {paymentModes.map((item) => (
                                <SelectItem key={item} value={item}>
                                    {formatEnum(item)}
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
                <EmptyState message="No income entries found." />
            ) : (
                <div className="overflow-hidden rounded-xl border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Mode</TableHead>
                                <TableHead>Reference</TableHead>
                                <TableHead>Voucher</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {entries.map((entry) => (
                                <TableRow key={entry.id}>
                                    <TableCell>
                                        {formatDate(entry.incomeDate)}
                                    </TableCell>
                                    <TableCell>
                                        {entry.categoryName ?? "-"}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        ₹{formatCurrency(entry.amount)}
                                    </TableCell>
                                    <TableCell>
                                        {formatEnum(entry.paymentMode)}
                                        {entry.bankName && (
                                            <div className="text-xs text-slate-500">
                                                {entry.bankName} · ••••
                                                {entry.accountNumberLast4}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell className="max-w-[180px] truncate text-xs text-slate-500">
                                        {entry.referenceNumber || "-"}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">
                                        {entry.voucherNumber || "-"}
                                    </TableCell>
                                    <TableCell>
                                        <FinanceStatusBadge
                                            value={entry.status}
                                        />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {isOwner &&
                                        entry.status === "POSTED" ? (
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="xs"
                                                    variant="outline"
                                                    onClick={() =>
                                                        openEdit(entry)
                                                    }
                                                >
                                                    Edit
                                                </Button>
                                                <Button
                                                    size="xs"
                                                    variant="destructive"
                                                    onClick={() =>
                                                        handleReverse(entry)
                                                    }
                                                >
                                                    Reverse
                                                </Button>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-slate-400">
                                                {entry.status === "POSTED"
                                                    ? "Posted"
                                                    : "-"}
                                            </span>
                                        )}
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

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? "Edit Income" : "Record Income"}
                        </DialogTitle>
                        <DialogDescription>
                            {editing
                                ? "Posted amounts, dates, categories and payment details are immutable. Only the reference and description can be corrected."
                                : "Posts a balanced receipt journal immediately."}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {!editing && (
                            <>
                                <div>
                                    <Label>Income Category</Label>
                                    <Select
                                        value={categoryId}
                                        onValueChange={setCategoryId}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((category) => (
                                                <SelectItem
                                                    key={category.id}
                                                    value={category.id}
                                                >
                                                    {category.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <Label>Amount</Label>
                                        <Input
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            value={amount}
                                            onChange={(event) =>
                                                setAmount(event.target.value)
                                            }
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label>Date</Label>
                                        <Input
                                            type="date"
                                            value={incomeDate}
                                            onChange={(event) =>
                                                setIncomeDate(
                                                    event.target.value
                                                )
                                            }
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <Label>Payment Mode</Label>
                                        <Select
                                            value={mode}
                                            onValueChange={(value) => {
                                                setMode(value);
                                                if (value === "CASH") {
                                                    setBankAccountId("");
                                                }
                                            }}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {paymentModes.map((item) => (
                                                    <SelectItem
                                                        key={item}
                                                        value={item}
                                                    >
                                                        {formatEnum(item)}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label>Bank Account</Label>
                                        <Select
                                            value={bankAccountId || "none"}
                                            onValueChange={(value) =>
                                                setBankAccountId(
                                                    value === "none"
                                                        ? ""
                                                        : value
                                                )
                                            }
                                            disabled={mode === "CASH"}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">
                                                    None
                                                </SelectItem>
                                                {bankAccounts.map((account) => (
                                                    <SelectItem
                                                        key={account.id}
                                                        value={account.id}
                                                    >
                                                        {account.bankName} · ••••
                                                        {
                                                            account.accountNumberLast4
                                                        }
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </>
                        )}

                        {editing && (
                            <div className="rounded-lg border bg-slate-50 px-4 py-3 text-sm text-slate-600">
                                <p className="font-medium text-slate-800">
                                    {editing.categoryName ?? "Income"} · ₹
                                    {formatCurrency(editing.amount)}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    {formatDate(editing.incomeDate)} ·{" "}
                                    {formatEnum(editing.paymentMode)}
                                    {editing.voucherNumber
                                        ? ` · ${editing.voucherNumber}`
                                        : ""}
                                </p>
                            </div>
                        )}

                        <div>
                            <Label>Reference Number</Label>
                            <Input
                                value={referenceNumber}
                                onChange={(event) =>
                                    setReferenceNumber(event.target.value)
                                }
                            />
                        </div>

                        <div>
                            <Label>Description</Label>
                            <Input
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                            />
                        </div>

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
                                disabled={
                                    createState.isLoading ||
                                    updateState.isLoading
                                }
                            >
                                {editing ? "Save Changes" : "Record Income"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
