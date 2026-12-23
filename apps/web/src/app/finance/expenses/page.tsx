"use client";

import { useState } from "react";

import {
    useApproveFinanceExpenseMutation,
    useCreateFinanceExpenseMutation,
    useGetFinanceBankAccountsQuery,
    useGetFinanceCategoriesQuery,
    useGetFinanceExpensesQuery,
    usePostFinanceExpenseMutation,
    useRejectFinanceExpenseMutation,
    useReverseFinanceExpenseMutation,
    useUpdateFinanceExpenseMutation,
    type FinanceExpense,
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

type ExpenseForm = {
    categoryId: string;
    amount: string;
    expenseDate: string;
    paymentMode: string;
    bankAccountId: string;
    vendorName: string;
    invoiceNumber: string;
    description: string;
};

const emptyForm = (): ExpenseForm => ({
    categoryId: "",
    amount: "",
    expenseDate: getLocalDateString(),
    paymentMode: "CASH",
    bankAccountId: "",
    vendorName: "",
    invoiceNumber: "",
    description: "",
});

export default function FinanceExpensesPage() {
    const { isOwner, roleReady } = useFinanceRole();

    const [search, setSearch] = useState("");
    const [approvalStatus, setApprovalStatus] = useState("all");
    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(1);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<FinanceExpense | null>(null);
    const [form, setForm] = useState<ExpenseForm>(emptyForm());
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const { data, isLoading } = useGetFinanceExpensesQuery({
        page,
        limit: 25,
        search: search.trim() || undefined,
        approvalStatus:
            approvalStatus === "all" ? undefined : approvalStatus,
        status: status === "all" ? undefined : status,
    });

    const { data: categoryData } = useGetFinanceCategoriesQuery({
        page: 1,
        limit: 100,
        kind: "EXPENSE",
        isActive: "true",
    });
    const { data: bankData } = useGetFinanceBankAccountsQuery({
        page: 1,
        limit: 100,
        isActive: "true",
    });

    const [createExpense, createState] = useCreateFinanceExpenseMutation();
    const [updateExpense, updateState] = useUpdateFinanceExpenseMutation();
    const [approveExpense] = useApproveFinanceExpenseMutation();
    const [rejectExpense] = useRejectFinanceExpenseMutation();
    const [postExpense] = usePostFinanceExpenseMutation();
    const [reverseExpense] = useReverseFinanceExpenseMutation();

    const expenses = data?.data.items ?? [];
    const pagination = data?.data.pagination;
    const categories = categoryData?.data.items ?? [];
    const bankAccounts = bankData?.data.items ?? [];

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm());
        setError("");
        setDialogOpen(true);
    };

    const openEdit = (expense: FinanceExpense) => {
        setEditing(expense);
        setForm({
            categoryId: expense.categoryId,
            amount: expense.amount,
            expenseDate: expense.expenseDate,
            paymentMode: expense.paymentMode,
            bankAccountId: expense.bankAccountId ?? "",
            vendorName: expense.vendorName ?? "",
            invoiceNumber: expense.invoiceNumber ?? "",
            description: expense.description ?? "",
        });
        setError("");
        setDialogOpen(true);
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");

        if (!form.categoryId) {
            setError("Select an expense category.");
            return;
        }

        if (form.paymentMode === "CASH" && form.bankAccountId) {
            setError("Cash expenses cannot be linked to a bank account.");
            return;
        }

        const payload = {
            categoryId: form.categoryId,
            amount: form.amount,
            expenseDate: form.expenseDate,
            paymentMode: form.paymentMode,
            bankAccountId:
                form.paymentMode === "CASH"
                    ? null
                    : form.bankAccountId || null,
            vendorName: form.vendorName.trim() || undefined,
            invoiceNumber: form.invoiceNumber.trim() || undefined,
            description: form.description.trim() || undefined,
        };

        try {
            if (editing) {
                await updateExpense({
                    id: editing.id,
                    body: payload,
                }).unwrap();
                setNotice("Expense updated.");
            } else {
                await createExpense(payload).unwrap();
                setNotice(
                    "Expense submitted. It is pending school owner approval."
                );
            }

            setDialogOpen(false);
        } catch (submitError) {
            setError(
                getApiErrorMessage(
                    submitError,
                    "Failed to save the expense."
                )
            );
        }
    };

    const runAction = async (
        action: () => Promise<unknown>,
        successMessage: string,
        fallback: string
    ) => {
        setError("");
        setNotice("");

        try {
            await action();
            setNotice(successMessage);
        } catch (actionError) {
            setError(getApiErrorMessage(actionError, fallback));
        }
    };

    const handleApprove = (expense: FinanceExpense) =>
        runAction(
            () => approveExpense(expense.id).unwrap(),
            "Expense approved. It can now be posted.",
            "Failed to approve expense."
        );

    const handleReject = (expense: FinanceExpense) => {
        const reason = window.prompt("Reason for rejection (optional):");

        if (reason === null) {
            return;
        }

        runAction(
            () =>
                rejectExpense({
                    id: expense.id,
                    reason: reason.trim() || undefined,
                }).unwrap(),
            "Expense rejected.",
            "Failed to reject expense."
        );
    };

    const handlePost = (expense: FinanceExpense) =>
        runAction(
            () => postExpense(expense.id).unwrap(),
            "Expense posted to the ledger.",
            "Failed to post expense."
        );

    const handleReverse = (expense: FinanceExpense) => {
        if (
            !window.confirm(
                "Reverse this posted expense? A reversal journal will be posted."
            )
        ) {
            return;
        }

        runAction(
            () => reverseExpense({ id: expense.id }).unwrap(),
            "Expense reversed.",
            "Failed to reverse expense."
        );
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Expenses"
                description="Accountants submit expenses; the school owner approves and posts them."
                actions={
                    roleReady ? (
                        <Button onClick={openCreate}>New Expense</Button>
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
                        placeholder="Vendor, invoice or description"
                    />
                </div>
                <div className="w-44">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Approval
                    </Label>
                    <Select
                        value={approvalStatus}
                        onValueChange={(value) => {
                            setApprovalStatus(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="PENDING">Pending</SelectItem>
                            <SelectItem value="APPROVED">Approved</SelectItem>
                            <SelectItem value="REJECTED">Rejected</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="w-36">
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
                            <SelectItem value="DRAFT">Draft</SelectItem>
                            <SelectItem value="POSTED">Posted</SelectItem>
                            <SelectItem value="REVERSED">Reversed</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {isLoading ? (
                <div className="h-64 animate-pulse rounded-xl border bg-white" />
            ) : expenses.length === 0 ? (
                <EmptyState message="No expenses found." />
            ) : (
                <div className="overflow-hidden rounded-xl border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Category / Vendor</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Approval</TableHead>
                                <TableHead>Posting</TableHead>
                                <TableHead>Voucher</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {expenses.map((expense) => {
                                const editable =
                                    expense.status === "DRAFT" &&
                                    expense.approvalStatus === "PENDING";

                                return (
                                    <TableRow key={expense.id}>
                                        <TableCell>
                                            {formatDate(expense.expenseDate)}
                                            <div className="text-xs text-slate-500">
                                                {formatEnum(
                                                    expense.paymentMode
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium">
                                                {expense.categoryName ?? "-"}
                                            </div>
                                            <div className="text-xs text-slate-500">
                                                {expense.vendorName || "-"}
                                                {expense.invoiceNumber
                                                    ? ` · ${expense.invoiceNumber}`
                                                    : ""}
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            ₹{formatCurrency(expense.amount)}
                                        </TableCell>
                                        <TableCell>
                                            <FinanceStatusBadge
                                                kind="approval"
                                                value={expense.approvalStatus}
                                            />
                                            {expense.approverName && (
                                                <div className="mt-1 text-xs text-slate-500">
                                                    {expense.approverName}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <FinanceStatusBadge
                                                value={expense.status}
                                            />
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            {expense.voucherNumber || "-"}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex flex-wrap justify-end gap-2">
                                                {editable && (
                                                    <Button
                                                        size="xs"
                                                        variant="outline"
                                                        onClick={() =>
                                                            openEdit(expense)
                                                        }
                                                    >
                                                        Edit
                                                    </Button>
                                                )}

                                                {isOwner &&
                                                    expense.approvalStatus ===
                                                        "PENDING" &&
                                                    expense.status ===
                                                        "DRAFT" && (
                                                        <>
                                                            <Button
                                                                size="xs"
                                                                onClick={() =>
                                                                    handleApprove(
                                                                        expense
                                                                    )
                                                                }
                                                            >
                                                                Approve
                                                            </Button>
                                                            <Button
                                                                size="xs"
                                                                variant="destructive"
                                                                onClick={() =>
                                                                    handleReject(
                                                                        expense
                                                                    )
                                                                }
                                                            >
                                                                Reject
                                                            </Button>
                                                        </>
                                                    )}

                                                {isOwner &&
                                                    expense.approvalStatus ===
                                                        "APPROVED" &&
                                                    expense.status ===
                                                        "DRAFT" && (
                                                        <Button
                                                            size="xs"
                                                            onClick={() =>
                                                                handlePost(
                                                                    expense
                                                                )
                                                            }
                                                        >
                                                            Post
                                                        </Button>
                                                    )}

                                                {isOwner &&
                                                    expense.status ===
                                                        "POSTED" && (
                                                        <Button
                                                            size="xs"
                                                            variant="destructive"
                                                            onClick={() =>
                                                                handleReverse(
                                                                    expense
                                                                )
                                                            }
                                                        >
                                                            Reverse
                                                        </Button>
                                                    )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}

            {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between text-sm text-slate-500">
                    <span>
                        Page {pagination.page} of {pagination.totalPages} ·{" "}
                        {pagination.total} expenses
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
                            {editing ? "Edit Expense" : "New Expense"}
                        </DialogTitle>
                        <DialogDescription>
                            Expenses start as pending and are posted only after
                            owner approval.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label>Expense Category</Label>
                            <Select
                                value={form.categoryId}
                                onValueChange={(value) =>
                                    setForm((previous) => ({
                                        ...previous,
                                        categoryId: value,
                                    }))
                                }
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
                                    value={form.amount}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            amount: event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>
                            <div>
                                <Label>Date</Label>
                                <Input
                                    type="date"
                                    value={form.expenseDate}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            expenseDate: event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Payment Mode</Label>
                                <Select
                                    value={form.paymentMode}
                                    onValueChange={(value) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            paymentMode: value,
                                            bankAccountId:
                                                value === "CASH"
                                                    ? ""
                                                    : previous.bankAccountId,
                                        }))
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {paymentModes.map((item) => (
                                            <SelectItem key={item} value={item}>
                                                {formatEnum(item)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Bank Account</Label>
                                <Select
                                    value={form.bankAccountId || "none"}
                                    onValueChange={(value) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            bankAccountId:
                                                value === "none" ? "" : value,
                                        }))
                                    }
                                    disabled={form.paymentMode === "CASH"}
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
                                                {account.accountNumberLast4}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Vendor</Label>
                                <Input
                                    value={form.vendorName}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            vendorName: event.target.value,
                                        }))
                                    }
                                />
                            </div>
                            <div>
                                <Label>Invoice Number</Label>
                                <Input
                                    value={form.invoiceNumber}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            invoiceNumber:
                                                event.target.value,
                                        }))
                                    }
                                />
                            </div>
                        </div>

                        <div>
                            <Label>Description</Label>
                            <Input
                                value={form.description}
                                onChange={(event) =>
                                    setForm((previous) => ({
                                        ...previous,
                                        description: event.target.value,
                                    }))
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
                                {editing
                                    ? "Save Changes"
                                    : "Submit for Approval"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
