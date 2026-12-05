
"use client";

import { useState } from "react";
import {
    useGetStudentFeeAssignmentsQuery,
    useCreateStudentFeeAssignmentMutation,
    useGetStudentsQuery,
    useGetFeeStructuresQuery,
} from "@/lib/api";

export default function FeesPage() {
    const { data: assignmentsData, isLoading } =
        useGetStudentFeeAssignmentsQuery();

    const { data: studentsData } = useGetStudentsQuery();
    const { data: feeStructuresData } = useGetFeeStructuresQuery();

    const [createAssignment, { isLoading: isSaving }] =
        useCreateStudentFeeAssignmentMutation();

    const [studentId, setStudentId] = useState("");
    const [feeStructureId, setFeeStructureId] = useState("");
    const [amount, setAmount] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [message, setMessage] = useState("");

    const students = studentsData?.data ?? [];
    const feeStructures = feeStructuresData?.data ?? [];
    const assignments = assignmentsData?.data ?? [];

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
        } catch (error: any) {
            setMessage(
                error?.data?.message || "Failed to assign fee."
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

            <div className="grid gap-4 sm:grid-cols-2">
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
                        ₹
                        {assignments
                            .reduce(
                                (total: number, item: any) =>
                                    total + Number(item.amount || 0),
                                0
                            )
                            .toLocaleString("en-IN")}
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
                                    <th className="px-4 py-3">Due Date</th>
                                    <th className="px-4 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {assignments.map((item: any) => (
                                    <tr key={item.id} className="border-b">
                                        <td className="px-4 py-3 font-medium">
                                            {item.feeName}
                                        </td>
                                        <td className="px-4 py-3">
                                            ₹{Number(item.amount).toLocaleString("en-IN")}
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.dueDate || "-"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">
                                                {item.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}

                                {assignments.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={4}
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
        </div>
    );
}
