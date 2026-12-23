"use client";

import { useState } from "react";

import {
    useCreateFinanceBankAccountMutation,
    useGetFinanceBankAccountsQuery,
    useUpdateFinanceBankAccountMutation,
    useUpdateFinanceBankAccountStatusMutation,
    type FinanceBankAccount,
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
    getApiErrorMessage,
    useFinanceRole,
} from "@/components/finance/finance-ui";

type BankForm = {
    bankName: string;
    accountName: string;
    accountNumber: string;
    branch: string;
    ifsc: string;
    openingBalance: string;
    openingDate: string;
};

const emptyForm: BankForm = {
    bankName: "",
    accountName: "",
    accountNumber: "",
    branch: "",
    ifsc: "",
    openingBalance: "0.00",
    openingDate: "",
};

export default function FinanceBankAccountsPage() {
    const { isOwner, roleReady } = useFinanceRole();

    const [search, setSearch] = useState("");
    const [active, setActive] = useState("all");
    const [page, setPage] = useState(1);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<FinanceBankAccount | null>(null);
    const [form, setForm] = useState<BankForm>(emptyForm);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const { data, isLoading } = useGetFinanceBankAccountsQuery({
        page,
        limit: 25,
        search: search.trim() || undefined,
        isActive: active === "all" ? undefined : active,
    });

    const [createBankAccount, createState] =
        useCreateFinanceBankAccountMutation();
    const [updateBankAccount, updateState] =
        useUpdateFinanceBankAccountMutation();
    const [updateStatus] = useUpdateFinanceBankAccountStatusMutation();

    const accounts = data?.data.items ?? [];
    const pagination = data?.data.pagination;

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setError("");
        setDialogOpen(true);
    };

    const openEdit = (account: FinanceBankAccount) => {
        setEditing(account);
        setForm({
            bankName: account.bankName,
            accountName: account.accountName,
            accountNumber: "",
            branch: account.branch ?? "",
            ifsc: account.ifsc ?? "",
            openingBalance: account.openingBalance,
            openingDate: account.openingDate ?? "",
        });
        setError("");
        setDialogOpen(true);
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");

        try {
            if (editing) {
                await updateBankAccount({
                    id: editing.id,
                    body: {
                        bankName: form.bankName.trim(),
                        accountName: form.accountName.trim(),
                        branch: form.branch.trim() || undefined,
                        ifsc: form.ifsc.trim() || undefined,
                    },
                }).unwrap();
                setNotice("Bank account updated.");
            } else {
                await createBankAccount({
                    bankName: form.bankName.trim(),
                    accountName: form.accountName.trim(),
                    accountNumber: form.accountNumber.trim(),
                    branch: form.branch.trim() || undefined,
                    ifsc: form.ifsc.trim() || undefined,
                    openingBalance: form.openingBalance || "0.00",
                    openingDate: form.openingDate || null,
                }).unwrap();
                setNotice(
                    "Bank account added. Only the last 4 digits are stored for display."
                );
            }

            setDialogOpen(false);
        } catch (submitError) {
            setError(
                getApiErrorMessage(
                    submitError,
                    "Failed to save the bank account."
                )
            );
        }
    };

    const handleToggle = async (account: FinanceBankAccount) => {
        setError("");
        setNotice("");

        try {
            await updateStatus({
                id: account.id,
                isActive: !account.isActive,
            }).unwrap();
            setNotice(
                account.isActive
                    ? "Bank account deactivated."
                    : "Bank account activated."
            );
        } catch (toggleError) {
            setError(
                getApiErrorMessage(
                    toggleError,
                    "Failed to update bank account status."
                )
            );
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Bank Accounts"
                description="Masked bank details linked to asset ledger accounts."
                actions={
                    roleReady && isOwner ? (
                        <Button onClick={openCreate}>New Bank Account</Button>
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
                <div className="min-w-[200px] flex-1">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Search
                    </Label>
                    <Input
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                        placeholder="Bank, account name, IFSC or last 4 digits"
                    />
                </div>
                <div className="w-40">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Status
                    </Label>
                    <select
                        value={active}
                        onChange={(event) => {
                            setActive(event.target.value);
                            setPage(1);
                        }}
                        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                        <option value="all">All</option>
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                    </select>
                </div>
            </div>

            {isLoading ? (
                <div className="h-64 animate-pulse rounded-xl border bg-white" />
            ) : accounts.length === 0 ? (
                <EmptyState message="No bank accounts added yet." />
            ) : (
                <div className="overflow-hidden rounded-xl border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Bank</TableHead>
                                <TableHead>Account</TableHead>
                                <TableHead>Branch / IFSC</TableHead>
                                <TableHead>Ledger</TableHead>
                                <TableHead>Opening</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {accounts.map((account) => (
                                <TableRow key={account.id}>
                                    <TableCell className="font-medium">
                                        {account.bankName}
                                    </TableCell>
                                    <TableCell>
                                        {account.accountName}
                                        <div className="font-mono text-xs text-slate-500">
                                            •••• {account.accountNumberLast4}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm text-slate-600">
                                        {account.branch || "-"}
                                        <div className="font-mono text-xs text-slate-500">
                                            {account.ifsc || "-"}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm">
                                        {account.ledgerCode
                                            ? `${account.ledgerCode} - ${
                                                  account.ledgerName ?? ""
                                              }`
                                            : "-"}
                                    </TableCell>
                                    <TableCell>
                                        ₹
                                        {formatCurrency(
                                            account.openingBalance
                                        )}
                                        {account.openingDate && (
                                            <div className="text-xs text-slate-500">
                                                {formatDate(
                                                    account.openingDate
                                                )}
                                            </div>
                                        )}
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
                                    <TableCell className="text-right">
                                        {isOwner ? (
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="xs"
                                                    variant="outline"
                                                    onClick={() =>
                                                        openEdit(account)
                                                    }
                                                >
                                                    Edit
                                                </Button>
                                                <Button
                                                    size="xs"
                                                    variant="outline"
                                                    onClick={() =>
                                                        handleToggle(account)
                                                    }
                                                >
                                                    {account.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </Button>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-slate-400">
                                                Read only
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
                        {pagination.total} accounts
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
                            {editing ? "Edit Bank Account" : "New Bank Account"}
                        </DialogTitle>
                        <DialogDescription>
                            Full account numbers are never stored or returned;
                            only the last 4 digits are kept.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Bank Name</Label>
                                <Input
                                    value={form.bankName}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            bankName: event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>
                            <div>
                                <Label>Account Name</Label>
                                <Input
                                    value={form.accountName}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            accountName: event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>
                        </div>

                        {!editing && (
                            <div>
                                <Label>Account Number</Label>
                                <Input
                                    inputMode="numeric"
                                    pattern="\d{4,20}"
                                    value={form.accountNumber}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            accountNumber:
                                                event.target.value,
                                        }))
                                    }
                                    required
                                    placeholder="4 to 20 digits"
                                />
                            </div>
                        )}

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Branch</Label>
                                <Input
                                    value={form.branch}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            branch: event.target.value,
                                        }))
                                    }
                                />
                            </div>
                            <div>
                                <Label>IFSC</Label>
                                <Input
                                    value={form.ifsc}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            ifsc: event.target.value.toUpperCase(),
                                        }))
                                    }
                                    placeholder="e.g. HDFC0001234"
                                />
                            </div>
                        </div>

                        {!editing && (
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <Label>Opening Balance</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={form.openingBalance}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                openingBalance:
                                                    event.target.value,
                                            }))
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>Opening Date</Label>
                                    <Input
                                        type="date"
                                        value={form.openingDate}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                openingDate:
                                                    event.target.value,
                                            }))
                                        }
                                    />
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
                                disabled={
                                    createState.isLoading ||
                                    updateState.isLoading
                                }
                            >
                                {editing ? "Save Changes" : "Add Bank Account"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
