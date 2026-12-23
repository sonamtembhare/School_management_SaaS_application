"use client";

import { useState } from "react";

import {
    useCreateFinanceJournalMutation,
    useGetFinanceAccountsQuery,
    useGetFinanceJournalByIdQuery,
    useGetFinanceJournalsQuery,
    useReverseFinanceJournalMutation,
    type FinanceJournal,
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

const voucherTypes = ["RECEIPT", "PAYMENT", "CONTRA", "JOURNAL"];

type JournalLineForm = {
    accountId: string;
    debit: string;
    credit: string;
    description: string;
};

const emptyLine = (): JournalLineForm => ({
    accountId: "",
    debit: "",
    credit: "",
    description: "",
});

export default function FinanceJournalsPage() {
    const { isOwner, roleReady } = useFinanceRole();

    const [search, setSearch] = useState("");
    const [voucherType, setVoucherType] = useState("all");
    const [status, setStatus] = useState("all");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [page, setPage] = useState(1);

    const [createOpen, setCreateOpen] = useState(false);
    const [entryDate, setEntryDate] = useState(getLocalDateString());
    const [formVoucherType, setFormVoucherType] = useState("JOURNAL");
    const [narration, setNarration] = useState("");
    const [lines, setLines] = useState<JournalLineForm[]>([
        emptyLine(),
        emptyLine(),
    ]);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [detailId, setDetailId] = useState<string | null>(null);

    const { data, isLoading } = useGetFinanceJournalsQuery({
        page,
        limit: 25,
        search: search.trim() || undefined,
        voucherType: voucherType === "all" ? undefined : voucherType,
        status: status === "all" ? undefined : status,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
    });

    const { data: accountData } = useGetFinanceAccountsQuery({
        page: 1,
        limit: 200,
        isActive: "true",
    });

    const { data: detailData, isLoading: detailLoading } =
        useGetFinanceJournalByIdQuery(detailId ?? "", {
            skip: !detailId,
        });

    const [createJournal, createState] = useCreateFinanceJournalMutation();
    const [reverseJournal] = useReverseFinanceJournalMutation();

    const journals = data?.data.items ?? [];
    const pagination = data?.data.pagination;
    const accounts = accountData?.data.items ?? [];
    const detail = detailData?.data;

    const openCreate = () => {
        setEntryDate(getLocalDateString());
        setFormVoucherType("JOURNAL");
        setNarration("");
        setLines([emptyLine(), emptyLine()]);
        setError("");
        setCreateOpen(true);
    };

    const updateLine = (
        index: number,
        field: keyof JournalLineForm,
        value: string
    ) => {
        setLines((previous) =>
            previous.map((line, lineIndex) =>
                lineIndex === index ? { ...line, [field]: value } : line
            )
        );
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");

        const payloadLines = lines
            .filter((line) => line.accountId)
            .map((line) => ({
                accountId: line.accountId,
                debit: line.debit || undefined,
                credit: line.credit || undefined,
                description: line.description.trim() || undefined,
            }));

        if (payloadLines.length < 2) {
            setError("A journal requires at least two account lines.");
            return;
        }

        try {
            await createJournal({
                voucherType: formVoucherType,
                entryDate,
                narration: narration.trim() || undefined,
                lines: payloadLines,
            }).unwrap();
            setNotice("Journal posted successfully.");
            setCreateOpen(false);
        } catch (submitError) {
            setError(
                getApiErrorMessage(
                    submitError,
                    "Failed to post journal."
                )
            );
        }
    };

    const handleReverse = async (journal: FinanceJournal) => {
        if (
            !window.confirm(
                `Reverse journal ${journal.voucherNumber}? A reversing entry will be posted.`
            )
        ) {
            return;
        }

        setError("");
        setNotice("");

        try {
            await reverseJournal({ id: journal.id }).unwrap();
            setNotice("Journal reversed.");
            setDetailId(null);
        } catch (reverseError) {
            setError(
                getApiErrorMessage(
                    reverseError,
                    "Failed to reverse journal."
                )
            );
        }
    };

    const totalDebit = lines.reduce(
        (total, line) => total + Number(line.debit || 0),
        0
    );
    const totalCredit = lines.reduce(
        (total, line) => total + Number(line.credit || 0),
        0
    );

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Journals"
                description="Double-entry journals, vouchers and reversals."
                actions={
                    roleReady && isOwner ? (
                        <Button onClick={openCreate}>Manual Journal</Button>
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
                        placeholder="Voucher number or narration"
                    />
                </div>
                <div className="w-40">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Voucher Type
                    </Label>
                    <Select
                        value={voucherType}
                        onValueChange={(value) => {
                            setVoucherType(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            {voucherTypes.map((item) => (
                                <SelectItem key={item} value={item}>
                                    {formatEnum(item)}
                                </SelectItem>
                            ))}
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
                            <SelectItem value="POSTED">Posted</SelectItem>
                            <SelectItem value="REVERSED">Reversed</SelectItem>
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
            ) : journals.length === 0 ? (
                <EmptyState message="No journals found." />
            ) : (
                <div className="overflow-hidden rounded-xl border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Voucher</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Narration</TableHead>
                                <TableHead>Debit</TableHead>
                                <TableHead>Credit</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {journals.map((journal) => (
                                <TableRow key={journal.id}>
                                    <TableCell className="font-mono text-xs">
                                        {journal.voucherNumber}
                                    </TableCell>
                                    <TableCell>
                                        {formatDate(journal.entryDate)}
                                    </TableCell>
                                    <TableCell>
                                        {formatEnum(journal.voucherType)}
                                    </TableCell>
                                    <TableCell className="max-w-[220px] truncate text-sm text-slate-600">
                                        {journal.narration || "-"}
                                        {journal.referenceType && (
                                            <span className="ml-2 text-xs text-slate-400">
                                                {journal.referenceType}
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        ₹{formatCurrency(journal.totalDebit)}
                                    </TableCell>
                                    <TableCell>
                                        ₹{formatCurrency(journal.totalCredit)}
                                    </TableCell>
                                    <TableCell>
                                        <FinanceStatusBadge
                                            value={journal.status}
                                        />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                size="xs"
                                                variant="outline"
                                                onClick={() =>
                                                    setDetailId(journal.id)
                                                }
                                            >
                                                View
                                            </Button>
                                            {isOwner &&
                                                journal.status ===
                                                    "POSTED" &&
                                                !journal.referenceType &&
                                                !journal.reversalOfId && (
                                                    <Button
                                                        size="xs"
                                                        variant="destructive"
                                                        onClick={() =>
                                                            handleReverse(
                                                                journal
                                                            )
                                                        }
                                                    >
                                                        Reverse
                                                    </Button>
                                                )}
                                        </div>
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
                        {pagination.total} journals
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

            <Dialog
                open={Boolean(detailId)}
                onOpenChange={(open) => {
                    if (!open) {
                        setDetailId(null);
                    }
                }}
            >
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>
                            {detail?.voucherNumber ?? "Journal"}
                        </DialogTitle>
                        <DialogDescription>
                            {detail
                                ? `${formatEnum(detail.voucherType)} · ${formatDate(
                                      detail.entryDate
                                  )}`
                                : "Loading journal"}
                        </DialogDescription>
                    </DialogHeader>

                    {detailLoading || !detail ? (
                        <div className="h-40 animate-pulse rounded-lg bg-slate-100" />
                    ) : (
                        <div className="space-y-4">
                            {detail.narration && (
                                <p className="text-sm text-slate-600">
                                    {detail.narration}
                                </p>
                            )}

                            <div className="overflow-hidden rounded-lg border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Account</TableHead>
                                            <TableHead>Description</TableHead>
                                            <TableHead className="text-right">
                                                Debit
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Credit
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {(detail.lines ?? []).map((line) => (
                                            <TableRow key={line.id}>
                                                <TableCell>
                                                    <span className="font-mono text-xs">
                                                        {line.accountCode}
                                                    </span>
                                                    <div className="text-sm">
                                                        {line.accountName}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-sm text-slate-500">
                                                    {line.description || "-"}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {Number(line.debit) > 0
                                                        ? `₹${formatCurrency(
                                                              line.debit
                                                          )}`
                                                        : "-"}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {Number(line.credit) > 0
                                                        ? `₹${formatCurrency(
                                                              line.credit
                                                          )}`
                                                        : "-"}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                                <div className="flex items-center gap-2">
                                    <FinanceStatusBadge
                                        value={detail.status}
                                    />
                                    {detail.postedByName && (
                                        <span className="text-slate-500">
                                            Posted by {detail.postedByName}
                                        </span>
                                    )}
                                </div>
                                <div className="flex gap-4 font-medium">
                                    <span>
                                        Dr ₹
                                        {formatCurrency(detail.totalDebit)}
                                    </span>
                                    <span>
                                        Cr ₹
                                        {formatCurrency(detail.totalCredit)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDetailId(null)}
                        >
                            Close
                        </Button>
                        {isOwner &&
                            detail &&
                            detail.status === "POSTED" &&
                            !detail.referenceType &&
                            !detail.reversalOfId && (
                                <Button
                                    variant="destructive"
                                    onClick={() => handleReverse(detail)}
                                >
                                    Reverse Journal
                                </Button>
                            )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>Manual Journal</DialogTitle>
                        <DialogDescription>
                            Debits and credits must balance before posting.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <Label>Voucher Type</Label>
                                <Select
                                    value={formVoucherType}
                                    onValueChange={setFormVoucherType}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {voucherTypes.map((item) => (
                                            <SelectItem key={item} value={item}>
                                                {formatEnum(item)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Entry Date</Label>
                                <Input
                                    type="date"
                                    value={entryDate}
                                    onChange={(event) =>
                                        setEntryDate(event.target.value)
                                    }
                                    required
                                />
                            </div>
                            <div>
                                <Label>Narration</Label>
                                <Input
                                    value={narration}
                                    onChange={(event) =>
                                        setNarration(event.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div className="space-y-3">
                            {lines.map((line, index) => (
                                <div
                                    key={index}
                                    className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1.6fr_1fr_1fr_1.4fr_auto]"
                                >
                                    <Select
                                        value={line.accountId}
                                        onValueChange={(value) =>
                                            updateLine(
                                                index,
                                                "accountId",
                                                value
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Account" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {accounts.map((account) => (
                                                <SelectItem
                                                    key={account.id}
                                                    value={account.id}
                                                >
                                                    {account.code} -{" "}
                                                    {account.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        placeholder="Debit"
                                        value={line.debit}
                                        onChange={(event) =>
                                            updateLine(
                                                index,
                                                "debit",
                                                event.target.value
                                            )
                                        }
                                    />
                                    <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        placeholder="Credit"
                                        value={line.credit}
                                        onChange={(event) =>
                                            updateLine(
                                                index,
                                                "credit",
                                                event.target.value
                                            )
                                        }
                                    />
                                    <Input
                                        placeholder="Line description"
                                        value={line.description}
                                        onChange={(event) =>
                                            updateLine(
                                                index,
                                                "description",
                                                event.target.value
                                            )
                                        }
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        disabled={lines.length <= 2}
                                        onClick={() =>
                                            setLines((previous) =>
                                                previous.filter(
                                                    (_, lineIndex) =>
                                                        lineIndex !== index
                                                )
                                            )
                                        }
                                    >
                                        ×
                                    </Button>
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center justify-between">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setLines((previous) => [
                                        ...previous,
                                        emptyLine(),
                                    ])
                                }
                            >
                                Add Line
                            </Button>
                            <div className="flex gap-4 text-sm">
                                <span>Dr ₹{formatCurrency(totalDebit)}</span>
                                <span>Cr ₹{formatCurrency(totalCredit)}</span>
                                <span
                                    className={
                                        Math.abs(totalDebit - totalCredit) <
                                        0.005
                                            ? "text-emerald-600"
                                            : "text-red-600"
                                    }
                                >
                                    {Math.abs(totalDebit - totalCredit) <
                                    0.005
                                        ? "Balanced"
                                        : "Out of balance"}
                                </span>
                            </div>
                        </div>

                        {error && (
                            <p className="text-sm text-red-600">{error}</p>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setCreateOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    createState.isLoading ||
                                    Math.abs(totalDebit - totalCredit) >=
                                        0.005
                                }
                            >
                                Post Journal
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
