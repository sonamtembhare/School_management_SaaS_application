"use client";

import { useMemo, useState } from "react";

import {
    useCreateFinanceAccountMutation,
    useDeleteFinanceAccountMutation,
    useGetFinanceAccountsQuery,
    useUpdateFinanceAccountMutation,
    useUpdateFinanceAccountStatusMutation,
    type FinanceAccount,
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
    getApiErrorMessage,
    useFinanceRole,
} from "@/components/finance/finance-ui";

const accountTypes = ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"];

type AccountForm = {
    code: string;
    name: string;
    type: string;
    parentId: string;
    isCash: boolean;
    openingBalance: string;
    openingDate: string;
    description: string;
};

const emptyForm: AccountForm = {
    code: "",
    name: "",
    type: "ASSET",
    parentId: "",
    isCash: false,
    openingBalance: "0.00",
    openingDate: "",
    description: "",
};

export default function FinanceAccountsPage() {
    const { isOwner, roleReady } = useFinanceRole();

    const [search, setSearch] = useState("");
    const [type, setType] = useState("all");
    const [active, setActive] = useState("all");
    const [page, setPage] = useState(1);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<FinanceAccount | null>(null);
    const [form, setForm] = useState<AccountForm>(emptyForm);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const query = {
        page,
        limit: 25,
        search: search.trim() || undefined,
        type: type === "all" ? undefined : type,
        isActive: active === "all" ? undefined : active,
    };

    const { data, isLoading } = useGetFinanceAccountsQuery(query);
    const { data: parentOptionsData } = useGetFinanceAccountsQuery({
        page: 1,
        limit: 100,
        isActive: "true",
    });

    const [createAccount, createState] = useCreateFinanceAccountMutation();
    const [updateAccount, updateState] = useUpdateFinanceAccountMutation();
    const [updateStatus] = useUpdateFinanceAccountStatusMutation();
    const [deleteAccount] = useDeleteFinanceAccountMutation();

    const accounts = data?.data.items ?? [];
    const pagination = data?.data.pagination;

    const parentOptions = useMemo(
        () =>
            (parentOptionsData?.data.items ?? []).filter(
                (account) => account.id !== editing?.id
            ),
        [parentOptionsData, editing]
    );

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setError("");
        setDialogOpen(true);
    };

    const openEdit = (account: FinanceAccount) => {
        setEditing(account);
        setForm({
            code: account.code,
            name: account.name,
            type: account.type,
            parentId: account.parentId ?? "",
            isCash: account.isCash,
            openingBalance: account.openingBalance,
            openingDate: account.openingDate ?? "",
            description: account.description ?? "",
        });
        setError("");
        setDialogOpen(true);
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");

        try {
            if (editing) {
                await updateAccount({
                    id: editing.id,
                    body: {
                        name: form.name.trim(),
                        parentId: form.parentId || null,
                        isCash: form.isCash,
                        openingBalance: form.openingBalance,
                        openingDate: form.openingDate || null,
                        description: form.description || undefined,
                    },
                }).unwrap();
                setNotice("Account updated.");
            } else {
                await createAccount({
                    code: form.code.trim(),
                    name: form.name.trim(),
                    type: form.type,
                    parentId: form.parentId || null,
                    isCash: form.isCash,
                    openingBalance: form.openingBalance || "0.00",
                    openingDate: form.openingDate || null,
                    description: form.description || undefined,
                }).unwrap();
                setNotice("Account created.");
            }

            setDialogOpen(false);
        } catch (submitError) {
            setError(
                getApiErrorMessage(
                    submitError,
                    "Failed to save the account."
                )
            );
        }
    };

    const handleToggleStatus = async (account: FinanceAccount) => {
        setError("");
        setNotice("");

        try {
            await updateStatus({
                id: account.id,
                isActive: !account.isActive,
            }).unwrap();
            setNotice(
                account.isActive ? "Account deactivated." : "Account activated."
            );
        } catch (toggleError) {
            setError(
                getApiErrorMessage(
                    toggleError,
                    "Failed to update account status."
                )
            );
        }
    };

    const handleDelete = async (account: FinanceAccount) => {
        if (
            !window.confirm(
                `Delete account ${account.code} - ${account.name}?`
            )
        ) {
            return;
        }

        setError("");
        setNotice("");

        try {
            await deleteAccount(account.id).unwrap();
            setNotice("Account deleted.");
        } catch (deleteError) {
            setError(
                getApiErrorMessage(deleteError, "Failed to delete account.")
            );
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Chart of Accounts"
                description="Ledger accounts used by journals, income and expenses."
                actions={
                    roleReady && isOwner ? (
                        <Button onClick={openCreate}>New Account</Button>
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
                        placeholder="Code or account name"
                    />
                </div>
                <div className="w-44">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Type
                    </Label>
                    <Select
                        value={type}
                        onValueChange={(value) => {
                            setType(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All types</SelectItem>
                            {accountTypes.map((item) => (
                                <SelectItem key={item} value={item}>
                                    {item}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="w-40">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Status
                    </Label>
                    <Select
                        value={active}
                        onValueChange={(value) => {
                            setActive(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="true">Active</SelectItem>
                            <SelectItem value="false">Inactive</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {isLoading ? (
                <div className="h-64 animate-pulse rounded-xl border bg-white" />
            ) : accounts.length === 0 ? (
                <EmptyState message="No ledger accounts found. Initialize Finance setup or create an account." />
            ) : (
                <div className="overflow-hidden rounded-xl border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Code</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Cash</TableHead>
                                <TableHead>Opening Balance</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {accounts.map((account) => (
                                <TableRow key={account.id}>
                                    <TableCell className="font-mono text-xs">
                                        {account.code}
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-medium">
                                            {account.name}
                                        </div>
                                        {account.openingDate && (
                                            <div className="text-xs text-slate-500">
                                                Opened{" "}
                                                {formatDate(account.openingDate)}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell>{account.type}</TableCell>
                                    <TableCell>
                                        {account.isCash ? "Yes" : "-"}
                                    </TableCell>
                                    <TableCell>
                                        ₹
                                        {formatCurrency(
                                            account.openingBalance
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
                                                    variant="outline"
                                                    size="xs"
                                                    onClick={() =>
                                                        openEdit(account)
                                                    }
                                                >
                                                    Edit
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="xs"
                                                    onClick={() =>
                                                        handleToggleStatus(
                                                            account
                                                        )
                                                    }
                                                >
                                                    {account.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </Button>
                                                {!account.isSystem && (
                                                    <Button
                                                        variant="destructive"
                                                        size="xs"
                                                        onClick={() =>
                                                            handleDelete(
                                                                account
                                                            )
                                                        }
                                                    >
                                                        Delete
                                                    </Button>
                                                )}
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
                            {editing ? "Edit Account" : "New Account"}
                        </DialogTitle>
                        <DialogDescription>
                            Account code and type are immutable after creation.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Code</Label>
                                <Input
                                    value={form.code}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            code: event.target.value,
                                        }))
                                    }
                                    disabled={Boolean(editing)}
                                    required
                                    placeholder="e.g. 5010"
                                />
                            </div>
                            <div>
                                <Label>Type</Label>
                                <Select
                                    value={form.type}
                                    onValueChange={(value) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            type: value,
                                        }))
                                    }
                                    disabled={Boolean(editing)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {accountTypes.map((item) => (
                                            <SelectItem key={item} value={item}>
                                                {item}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div>
                            <Label>Name</Label>
                            <Input
                                value={form.name}
                                onChange={(event) =>
                                    setForm((previous) => ({
                                        ...previous,
                                        name: event.target.value,
                                    }))
                                }
                                required
                            />
                        </div>

                        <div>
                            <Label>Parent Account</Label>
                            <Select
                                value={form.parentId || "none"}
                                onValueChange={(value) =>
                                    setForm((previous) => ({
                                        ...previous,
                                        parentId:
                                            value === "none" ? "" : value,
                                    }))
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">
                                        No parent
                                    </SelectItem>
                                    {parentOptions
                                        .filter(
                                            (account) =>
                                                account.type === form.type
                                        )
                                        .map((account) => (
                                            <SelectItem
                                                key={account.id}
                                                value={account.id}
                                            >
                                                {account.code} - {account.name}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Opening Balance</Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={form.openingBalance}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            openingBalance: event.target.value,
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
                                            openingDate: event.target.value,
                                        }))
                                    }
                                />
                            </div>
                        </div>

                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={form.isCash}
                                disabled={form.type !== "ASSET"}
                                onChange={(event) =>
                                    setForm((previous) => ({
                                        ...previous,
                                        isCash: event.target.checked,
                                    }))
                                }
                            />
                            Cash account (asset accounts only)
                        </label>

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
                                {editing ? "Save Changes" : "Create Account"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
