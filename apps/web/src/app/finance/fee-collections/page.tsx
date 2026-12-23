"use client";

import { useState } from "react";

import {
    useGetFinanceFeeCollectionsQuery,
    usePostFinanceFeeCollectionsMutation,
    type FinanceFeeCollection,
} from "@/lib/api";

import { Badge } from "@/components/ui/badge";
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
    FinanceNotice,
    FinancePageHeader,
    formatCurrency,
    formatDate,
    formatEnum,
    getApiErrorMessage,
    useFinanceRole,
} from "@/components/finance/finance-ui";

export default function FinanceFeeCollectionsPage() {
    const { isOwner, roleReady } = useFinanceRole();

    const [search, setSearch] = useState("");
    const [posted, setPosted] = useState("false");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [page, setPage] = useState(1);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const { data, isLoading } = useGetFinanceFeeCollectionsQuery({
        page,
        limit: 25,
        search: search.trim() || undefined,
        posted: posted === "all" ? undefined : posted,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
    });

    const [postCollections, postState] = usePostFinanceFeeCollectionsMutation();

    const collections = data?.data.items ?? [];
    const pagination = data?.data.pagination;

    const toggleSelection = (collection: FinanceFeeCollection) => {
        if (collection.journalId) {
            return;
        }

        setSelectedIds((previous) =>
            previous.includes(collection.id)
                ? previous.filter((id) => id !== collection.id)
                : [...previous, collection.id]
        );
    };

    const handlePost = async () => {
        if (selectedIds.length === 0) {
            return;
        }

        setError("");
        setNotice("");

        try {
            const result = await postCollections({
                paymentIds: selectedIds,
            }).unwrap();
            const postedCount = result.data.postedCount;
            const skippedCount = result.data.alreadyPostedCount;

            setNotice(
                `${postedCount} fee collection${
                    postedCount === 1 ? "" : "s"
                } posted to the ledger${
                    skippedCount > 0
                        ? `; ${skippedCount} already posted`
                        : ""
                }.`
            );
            setSelectedIds([]);
        } catch (postError) {
            setError(
                getApiErrorMessage(
                    postError,
                    "Failed to post fee collections."
                )
            );
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <FinancePageHeader
                title="Fee Collections"
                description="Post collected fee payments to the ledger with an explicit, idempotent action."
                actions={
                    roleReady && isOwner ? (
                        <Button
                            onClick={handlePost}
                            disabled={
                                selectedIds.length === 0 ||
                                postState.isLoading
                            }
                        >
                            {postState.isLoading
                                ? "Posting..."
                                : `Post Selected (${selectedIds.length})`}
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
                        placeholder="Student, admission number, reference or fee"
                    />
                </div>
                <div className="w-44">
                    <Label className="mb-1 block text-xs text-slate-500">
                        Posting
                    </Label>
                    <Select
                        value={posted}
                        onValueChange={(value) => {
                            setPosted(value);
                            setSelectedIds([]);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="false">Not posted</SelectItem>
                            <SelectItem value="true">Posted</SelectItem>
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
            ) : collections.length === 0 ? (
                <EmptyState message="No fee collections found for this filter." />
            ) : (
                <div className="overflow-hidden rounded-xl border bg-white">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-10" />
                                <TableHead>Student</TableHead>
                                <TableHead>Fee</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Method</TableHead>
                                <TableHead>Payment Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Voucher</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {collections.map((collection) => {
                                const isPosted = Boolean(collection.journalId);

                                return (
                                    <TableRow key={collection.id}>
                                        <TableCell>
                                            <input
                                                type="checkbox"
                                                disabled={isPosted || !isOwner}
                                                checked={selectedIds.includes(
                                                    collection.id
                                                )}
                                                onChange={() =>
                                                    toggleSelection(collection)
                                                }
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium">
                                                {`${collection.studentFirstName ?? ""} ${
                                                    collection.studentLastName ?? ""
                                                }`.trim() || "-"}
                                            </div>
                                            <div className="text-xs text-slate-500">
                                                {collection.studentAdmissionNumber ||
                                                    "-"}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {collection.feeName || "-"}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            ₹
                                            {formatCurrency(collection.amount)}
                                        </TableCell>
                                        <TableCell>
                                            {formatEnum(collection.paymentMethod)}
                                            {collection.transactionReference && (
                                                <div className="text-xs text-slate-500">
                                                    {
                                                        collection.transactionReference
                                                    }
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {formatDate(collection.paymentDate)}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="secondary"
                                                className={
                                                    isPosted
                                                        ? "bg-emerald-100 text-emerald-700"
                                                        : "bg-amber-100 text-amber-700"
                                                }
                                            >
                                                {isPosted
                                                    ? "Posted"
                                                    : "Not posted"}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            {collection.voucherNumber || "-"}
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
                        {pagination.total} collections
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
