"use client";

import { useMemo, useState } from "react";

import {
    useCreateFinanceCategoryMutation,
    useDeleteFinanceCategoryMutation,
    useGetFinanceAccountsQuery,
    useGetFinanceCategoriesQuery,
    useUpdateFinanceCategoryMutation,
    useUpdateFinanceCategoryStatusMutation,
    type FinanceCategory,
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
    getApiErrorMessage,
    useFinanceRole,
} from "@/components/finance/finance-ui";

type CategoryForm = {
    kind: "INCOME" | "EXPENSE";
    name: string;
    accountId: string;
    description: string;
};

const emptyForm: CategoryForm = {
    kind: "INCOME",
    name: "",
    accountId: "",
    description: "",
};

export default function FinanceCategoriesPage() {
    const { isOwner, roleReady } = useFinanceRole();

    const [search, setSearch] = useState("");
    const [kind, setKind] = useState("all");
    const [active, setActive] = useState("all");
    const [page, setPage] = useState(1);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<FinanceCategory | null>(null);
    const [form, setForm] = useState<CategoryForm>(emptyForm);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const { data, isLoading } = useGetFinanceCategoriesQuery({
        page,
        limit: 25,
        search: search.trim() || undefined,
        kind: kind === "all" ? undefined : kind,
        isActive: active === "all" ? undefined : active,
    });

    const { data: accountData } = useGetFinanceAccountsQuery({
        page: 1,
        limit: 100,
        isActive: "true",
    });

    const [createCategory, createState] = useCreateFinanceCategoryMutation();
    const [updateCategory, updateState] = useUpdateFinanceCategoryMutation();
    const [updateStatus] = useUpdateFinanceCategoryStatusMutation();
    const [removeCategory] = useDeleteFinanceCategoryMutation();

    const categories = data?.data.items ?? [];
    const pagination = data?.data.pagination;

    const accountOptions = useMemo(
        () =>
            (accountData?.data.items ?? []).filter(
                (account) =>
                    account.type === form.kind &&
                    (account.isActive || account.id === editing?.accountId)
            ),
        [accountData, form.kind, editing]
    );

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setError("");
        setDialogOpen(true);
    };

    const openEdit = (category: FinanceCategory) => {
        setEditing(category);
        setForm({
            kind: category.kind as "INCOME" | "EXPENSE",
            name: category.name,
            accountId: category.accountId ?? "",
            description: category.description ?? "",
        });
        setError("");
        setDialogOpen(true);
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");

        if (!form.accountId) {
            setError("Select a ledger account for this category.");
            return;
        }

        try {
            if (editing) {
                await updateCategory({
                    id: editing.id,
                    body: {
                        kind: form.kind,
                        name: form.name.trim(),
                        accountId: form.accountId,
                        description: form.description || undefined,
                    },
                }).unwrap();
                setNotice("Category updated.");
            } else {
                await createCategory({
                    kind: form.kind,
                    name: form.name.trim(),
                    accountId: form.accountId,
                    description: form.description || undefined,
                }).unwrap();
                setNotice("Category created.");
            }

            setDialogOpen(false);
        } catch (submitError) {
            setError(
                getApiErrorMessage(
                    submitError,
                    "Failed to save the category."
                )
            );
        }
    };

    const handleToggle = async (category: FinanceCategory) => {
        setError("");
        setNotice("");

        try {
            await updateStatus({
                id: category.id,
                isActive: !category.isActive,
            }).unwrap();
            setNotice(
                category.isActive
                    ? "Category deactivated."
                    : "Category activated."
            );
        } catch (toggleError) {
            setError(
                getApiErrorMessage(
                    toggleError,
                    "Failed to update category status."
                )
            );
        }
    };

    const handleDelete = async (category: FinanceCategory) => {
        if (!window.confirm(`Delete category "${category.name}"?`)) {
            return;
        }

        setError("");
        setNotice("");

        try {
            await removeCategory(category.id).unwrap();
            setNotice("Category deleted.");
        } catch (deleteError) {
            setError(
                getApiErrorMessage(
                    deleteError,
                    "Failed to delete category."
                )
            );
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Finance Categories"
                description="Map income and expense categories to ledger accounts."
                actions={
                    roleReady && isOwner ? (
                        <Button onClick={openCreate}>New Category</Button>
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
                        placeholder="Category name"
                    />
                </div>
                <div className="w-40">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Kind
                    </Label>
                    <Select
                        value={kind}
                        onValueChange={(value) => {
                            setKind(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="INCOME">Income</SelectItem>
                            <SelectItem value="EXPENSE">Expense</SelectItem>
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
            ) : categories.length === 0 ? (
                <EmptyState message="No categories found. Initialize Finance setup or create a category." />
            ) : (
                <div className="overflow-hidden rounded-xl border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Kind</TableHead>
                                <TableHead>Ledger Account</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {categories.map((category) => (
                                <TableRow key={category.id}>
                                    <TableCell>
                                        <div className="font-medium">
                                            {category.name}
                                        </div>
                                        {category.description && (
                                            <div className="text-xs text-slate-500">
                                                {category.description}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell>{category.kind}</TableCell>
                                    <TableCell>
                                        {category.accountCode
                                            ? `${category.accountCode} - ${
                                                  category.accountName ?? ""
                                              }`
                                            : "-"}
                                    </TableCell>
                                    <TableCell>
                                        <FinanceStatusBadge
                                            kind="active"
                                            value={
                                                category.isActive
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
                                                        openEdit(category)
                                                    }
                                                >
                                                    Edit
                                                </Button>
                                                <Button
                                                    size="xs"
                                                    variant="outline"
                                                    onClick={() =>
                                                        handleToggle(category)
                                                    }
                                                >
                                                    {category.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </Button>
                                                {!category.isSystem && (
                                                    <Button
                                                        size="xs"
                                                        variant="destructive"
                                                        onClick={() =>
                                                            handleDelete(
                                                                category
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
                        {pagination.total} categories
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
                            {editing ? "Edit Category" : "New Category"}
                        </DialogTitle>
                        <DialogDescription>
                            Income categories use income accounts; expense
                            categories use expense accounts.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Kind</Label>
                                <Select
                                    value={form.kind}
                                    onValueChange={(value) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            kind: value as
                                                | "INCOME"
                                                | "EXPENSE",
                                            accountId: "",
                                        }))
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="INCOME">
                                            Income
                                        </SelectItem>
                                        <SelectItem value="EXPENSE">
                                            Expense
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Ledger Account</Label>
                                <Select
                                    value={form.accountId}
                                    onValueChange={(value) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            accountId: value,
                                        }))
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select account" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {accountOptions.map((account) => (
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
                                {editing ? "Save Changes" : "Create Category"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
