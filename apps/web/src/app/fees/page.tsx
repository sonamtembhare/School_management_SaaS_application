
"use client";

import { useState } from "react";
import {
    useGetStudentFeeAssignmentsQuery,
    useCreateStudentFeeAssignmentMutation,
    useGetStudentsQuery,
    useGetFeeStructuresQuery,
    useGetStudentFeePaymentsQuery,
    useCreateStudentFeePaymentMutation,
} from "@/lib/api";

import { Badge } from "@/components/ui/badge";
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

const paymentMethodOptions = [
    { value: "CASH", label: "Cash" },
    { value: "UPI", label: "UPI" },
    { value: "BANK_TRANSFER", label: "Bank Transfer" },
    { value: "CHEQUE", label: "Cheque" },
] as const;

function getApiErrorMessage(error: unknown, fallback: string): string {
    if (typeof error !== "object" || error === null || !("data" in error)) {
        return fallback;
    }

    const data = (error as { data?: unknown }).data;

    if (typeof data !== "object" || data === null || !("message" in data)) {
        return fallback;
    }

    const message = (data as { message?: unknown }).message;

    return typeof message === "string" && message.trim()
        ? message
        : fallback;
}

function formatCurrency(value: number | string): string {
    return Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function formatPaymentMethod(value: string): string {
    return value
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getRemainingAmount(assignment: any): number {
    return Math.max(
        Number(assignment?.amount || 0) -
            Number(assignment?.paidAmount || 0),
        0
    );
}

function getAssignmentStatusClass(status: string): string {
    if (status === "paid") {
        return "bg-emerald-100 text-emerald-700";
    }

    if (status === "partial") {
        return "bg-blue-100 text-blue-700";
    }

    return "bg-amber-100 text-amber-700";
}

export default function FeesPage() {
    const { data: assignmentsData, isLoading } =
        useGetStudentFeeAssignmentsQuery();

    const { data: studentsData } = useGetStudentsQuery();
    const { data: feeStructuresData } = useGetFeeStructuresQuery();

    const [createAssignment, { isLoading: isSaving }] =
        useCreateStudentFeeAssignmentMutation();

    const { data: paymentsData, isLoading: isPaymentsLoading } =
        useGetStudentFeePaymentsQuery();

    const [createPayment, { isLoading: isCollecting }] =
        useCreateStudentFeePaymentMutation();

    const [studentId, setStudentId] = useState("");
    const [feeStructureId, setFeeStructureId] = useState("");
    const [amount, setAmount] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [message, setMessage] = useState("");

    const [paymentAssignment, setPaymentAssignment] = useState<any>(null);
    const [paymentAmount, setPaymentAmount] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("CASH");
    const [transactionReference, setTransactionReference] = useState("");
    const [paymentDate, setPaymentDate] = useState("");
    const [paymentError, setPaymentError] = useState("");
    const [paymentNotice, setPaymentNotice] = useState("");

    const students = studentsData?.data ?? [];
    const feeStructures = feeStructuresData?.data ?? [];
    const assignments = assignmentsData?.data ?? [];
    const payments = paymentsData?.data ?? [];

    const totalAssignedAmount = assignments.reduce(
        (total: number, item: any) =>
            total + Number(item.amount || 0),
        0
    );

    const totalPaidAmount = assignments.reduce(
        (total: number, item: any) =>
            total + Number(item.paidAmount || 0),
        0
    );

    const totalOutstandingAmount = assignments.reduce(
        (total: number, item: any) =>
            total + getRemainingAmount(item),
        0
    );

    const paymentRemainingAmount = paymentAssignment
        ? getRemainingAmount(paymentAssignment)
        : 0;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setMessage("");

        try {
            await createAssignment({
                studentId,
                feeStructureId,
                amount,
                dueDate: dueDate || null,
            }).unwrap();

            setMessage("Fee assigned successfully.");
            setStudentId("");
            setFeeStructureId("");
            setAmount("");
            setDueDate("");
        } catch (error: unknown) {
            setMessage(
                getApiErrorMessage(error, "Failed to assign fee.")
            );
        }
    };

    const handleOpenPayment = (assignment: any) => {
        setPaymentAssignment(assignment);
        setPaymentAmount(
            getRemainingAmount(assignment).toFixed(2)
        );
        setPaymentMethod("CASH");
        setTransactionReference("");
        setPaymentDate(new Date().toISOString().slice(0, 10));
        setPaymentError("");
        setPaymentNotice("");
    };

    const handlePaymentDialogChange = (open: boolean) => {
        if (!open) {
            setPaymentAssignment(null);
            setPaymentError("");
        }
    };

    const handlePaymentSubmit = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        if (!paymentAssignment) {
            return;
        }

        setPaymentError("");
        setPaymentNotice("");

        try {
            await createPayment({
                assignmentId: paymentAssignment.id,
                body: {
                    amount: paymentAmount,
                    paymentMethod,
                    transactionReference:
                        transactionReference.trim() || null,
                    paymentDate,
                },
            }).unwrap();

            setPaymentAssignment(null);
            setPaymentNotice("Payment collected successfully.");
        } catch (error: unknown) {
            setPaymentError(
                getApiErrorMessage(
                    error,
                    "Failed to collect payment."
                )
            );
        }
    };

    return (
        <div className="space-y-6 p-6">
            <div>
                <h1 className="text-2xl font-semibold text-slate-900">
                    Student Fees
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                    Assign and manage student fee payments.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border bg-white p-5">
                    <p className="text-sm text-slate-500">
                        Total Assignments
                    </p>
                    <p className="mt-2 text-2xl font-semibold">
                        {assignments.length}
                    </p>
                </div>

                <div className="rounded-xl border bg-white p-5">
                    <p className="text-sm text-slate-500">
                        Total Assigned Amount
                    </p>
                    <p className="mt-2 text-2xl font-semibold">
                        ₹{formatCurrency(totalAssignedAmount)}
                    </p>
                </div>

                <div className="rounded-xl border bg-white p-5">
                    <p className="text-sm text-slate-500">
                        Total Paid
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-emerald-600">
                        ₹{formatCurrency(totalPaidAmount)}
                    </p>
                </div>

                <div className="rounded-xl border bg-white p-5">
                    <p className="text-sm text-slate-500">
                        Outstanding Balance
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-amber-600">
                        ₹{formatCurrency(totalOutstandingAmount)}
                    </p>
                </div>
            </div>

            <div className="rounded-xl border bg-white p-6">
                <h2 className="text-lg font-semibold text-slate-900">
                    Assign Fee to Student
                </h2>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Select Student
                            </label>
                            <select
                                value={studentId}
                                onChange={(e) => setStudentId(e.target.value)}
                                required
                                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                            >
                                <option value="">Select student</option>
                                {students.map((student: any) => (
                                    <option key={student.id} value={student.id}>
                                        {student.firstName} {student.lastName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Fee Structure
                            </label>
                            <select
                                value={feeStructureId}
                                onChange={(e) => {
                                    const selected = feeStructures.find(
                                        (fee: any) => fee.id === e.target.value
                                    );

                                    setFeeStructureId(e.target.value);
                                    setAmount(
                                        selected ? String(selected.amount) : ""
                                    );
                                }}
                                required
                                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                            >
                                <option value="">Select fee structure</option>
                                {feeStructures.map((fee: any) => (
                                    <option key={fee.id} value={fee.id}>
                                        {fee.feeName} - ₹{fee.amount}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Amount (₹)
                            </label>
                            <input
                                type="number"
                                min="1"
                                step="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                required
                                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                                placeholder="Enter amount"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Due Date
                            </label>
                            <input
                                type="date"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isSaving}
                        className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                    >
                        {isSaving ? "Assigning..." : "Assign Fee"}
                    </button>

                    {message && (
                        <p className="text-sm text-slate-700">
                            {message}
                        </p>
                    )}
                </form>
            </div>

            <div className="rounded-xl border bg-white p-6">
                <h2 className="text-lg font-semibold text-slate-900">
                    Fee Assignments
                </h2>

                {isLoading ? (
                    <p className="mt-4 text-sm text-slate-500">
                        Loading fee assignments...
                    </p>
                ) : (
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-slate-50 text-slate-600">
                                <tr>
                                    <th className="px-4 py-3">Fee Name</th>
                                    <th className="px-4 py-3">Amount</th>
                                    <th className="px-4 py-3">Paid</th>
                                    <th className="px-4 py-3">Balance</th>
                                    <th className="px-4 py-3">Due Date</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {assignments.map((item: any) => {
                                    const remainingAmount =
                                        getRemainingAmount(item);

                                    return (
                                        <tr key={item.id} className="border-b">
                                            <td className="px-4 py-3 font-medium">
                                                {item.feeName}
                                            </td>
                                            <td className="px-4 py-3">
                                                ₹{formatCurrency(item.amount)}
                                            </td>
                                            <td className="px-4 py-3 text-emerald-600">
                                                ₹{formatCurrency(item.paidAmount)}
                                            </td>
                                            <td className="px-4 py-3 text-amber-600">
                                                ₹{formatCurrency(remainingAmount)}
                                            </td>
                                            <td className="px-4 py-3">
                                                {item.dueDate || "-"}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant="secondary"
                                                    className={getAssignmentStatusClass(
                                                        item.status
                                                    )}
                                                >
                                                    {item.status}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleOpenPayment(item)
                                                    }
                                                    disabled={remainingAmount <= 0}
                                                >
                                                    {remainingAmount <= 0
                                                        ? "Paid"
                                                        : "Collect Payment"}
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}

                                {assignments.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-8 text-center text-slate-500"
                                        >
                                            No fee assignments found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="rounded-xl border bg-white p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">
                            Payment History
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            All collected fee payments for this school.
                        </p>
                    </div>

                    {paymentNotice && (
                        <p className="text-sm font-medium text-emerald-600">
                            {paymentNotice}
                        </p>
                    )}
                </div>

                {isPaymentsLoading ? (
                    <p className="mt-4 text-sm text-slate-500">
                        Loading payment history...
                    </p>
                ) : (
                    <div className="mt-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Payment Date</TableHead>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Fee</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Method</TableHead>
                                    <TableHead>Reference</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {payments.map((payment: any) => (
                                    <TableRow key={payment.id}>
                                        <TableCell>
                                            {payment.paymentDate || "-"}
                                        </TableCell>
                                        <TableCell>
                                            {`${payment.studentFirstName || ""} ${payment.studentLastName || ""}`.trim() ||
                                                "-"}
                                        </TableCell>
                                        <TableCell>
                                            {payment.feeName || "-"}
                                        </TableCell>
                                        <TableCell>
                                            ₹{formatCurrency(payment.amount)}
                                        </TableCell>
                                        <TableCell>
                                            {formatPaymentMethod(
                                                payment.paymentMethod
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {payment.transactionReference || "-"}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="secondary"
                                                className="bg-emerald-100 text-emerald-700"
                                            >
                                                {payment.status}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}

                                {payments.length === 0 && (
                                    <TableRow>
                                        <TableCell
                                            colSpan={7}
                                            className="py-8 text-center text-slate-500"
                                        >
                                            No payments collected yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </div>

            <Dialog
                open={!!paymentAssignment}
                onOpenChange={handlePaymentDialogChange}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Collect Fee Payment</DialogTitle>
                        <DialogDescription>
                            {paymentAssignment
                                ? `Record a payment for ${paymentAssignment.feeName}.`
                                : "Record a fee payment."}
                        </DialogDescription>
                    </DialogHeader>

                    {paymentAssignment && (
                        <form
                            onSubmit={handlePaymentSubmit}
                            className="space-y-4"
                        >
                            <div className="grid grid-cols-3 gap-3 rounded-lg border bg-slate-50 p-3 text-sm">
                                <div>
                                    <p className="text-xs text-slate-500">
                                        Fee Amount
                                    </p>
                                    <p className="mt-1 font-medium">
                                        ₹
                                        {formatCurrency(
                                            paymentAssignment.amount
                                        )}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500">
                                        Paid
                                    </p>
                                    <p className="mt-1 font-medium text-emerald-600">
                                        ₹
                                        {formatCurrency(
                                            paymentAssignment.paidAmount
                                        )}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500">
                                        Remaining
                                    </p>
                                    <p className="mt-1 font-medium text-amber-600">
                                        ₹
                                        {formatCurrency(
                                            paymentRemainingAmount
                                        )}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="paymentAmount">
                                    Payment Amount (₹)
                                </Label>
                                <Input
                                    id="paymentAmount"
                                    type="number"
                                    min="0.01"
                                    max={paymentRemainingAmount.toFixed(2)}
                                    step="0.01"
                                    value={paymentAmount}
                                    onChange={(event) =>
                                        setPaymentAmount(event.target.value)
                                    }
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Payment Method</Label>
                                <Select
                                    value={paymentMethod}
                                    onValueChange={setPaymentMethod}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select payment method" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {paymentMethodOptions.map((option) => (
                                            <SelectItem
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="transactionReference">
                                    Transaction / Reference No.
                                </Label>
                                <Input
                                    id="transactionReference"
                                    value={transactionReference}
                                    onChange={(event) =>
                                        setTransactionReference(
                                            event.target.value
                                        )
                                    }
                                    placeholder="UPI, cheque or bank reference"
                                />
                                <p className="text-xs text-slate-500">
                                    Optional for cash payments.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="paymentDate">
                                    Payment Date *
                                </Label>
                                <Input
                                    id="paymentDate"
                                    type="date"
                                    value={paymentDate}
                                    onChange={(event) =>
                                        setPaymentDate(event.target.value)
                                    }
                                    required
                                />
                            </div>

                            {paymentError && (
                                <p className="text-sm text-red-600">
                                    {paymentError}
                                </p>
                            )}

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        handlePaymentDialogChange(false)
                                    }
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={isCollecting}
                                >
                                    {isCollecting
                                        ? "Collecting..."
                                        : "Collect Payment"}
                                </Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
