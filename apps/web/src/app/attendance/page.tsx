
"use client";

import { useState } from "react";
import {
    useCreateAttendanceMutation,
    useGetAttendanceByDateQuery,
    useUpdateAttendanceMutation,
} from "@/lib/api";

type AttendanceRecord = {
    id: string;
    enrollmentId: string;
    attendanceDate: string;
    status: string;
    remarks?: string | null;
    markedBy?: string;
};

type AttendanceResponse = {
    success: boolean;
    message: string;
    data: AttendanceRecord[];
};

function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export default function AttendancePage() {
    const [selectedDate, setSelectedDate] = useState(getToday());
    const [enrollmentId, setEnrollmentId] = useState("");
    const [status, setStatus] = useState("PRESENT");
    const [remarks, setRemarks] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const {
        data: response,
        isLoading,
        isError,
    } = useGetAttendanceByDateQuery(selectedDate);

    const [createAttendance, { isLoading: isSaving }] =
        useCreateAttendanceMutation();

    const [updateAttendance] = useUpdateAttendanceMutation();

    const result = response as AttendanceResponse | undefined;
    const records = result?.data ?? [];

    const presentCount = records.filter(
        (item) => item.status === "PRESENT"
    ).length;

    const lateCount = records.filter(
        (item) => item.status === "LATE"
    ).length;

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setMessage("");
        setError("");

        try {
            await createAttendance({
                enrollmentId,
                attendanceDate: selectedDate,
                status,
                remarks,
            }).unwrap();

            setMessage("Attendance marked successfully.");
            setEnrollmentId("");
            setRemarks("");
            setStatus("PRESENT");
        } catch (err: unknown) {
            const apiError = err as {
                data?: { message?: string };
            };
            setError(
                apiError.data?.message || "Failed to mark attendance."
            );
        }
    }

    async function handleStatusUpdate(
        id: string,
        newStatus: string
    ) {
        setMessage("");
        setError("");

        try {
            await updateAttendance({
                id,
                body: {
                    status: newStatus,
                    remarks: "",
                },
            }).unwrap();

            setMessage("Attendance updated successfully.");
        } catch {
            setError("Failed to update attendance.");
        }
    }

    return (
        <div className="bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800">
                            Attendance Management
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Manage and track student attendance
                        </p>
                    </div>

                    <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-700 outline-none focus:border-blue-500"
                    />
                </div>

                {message && (
                    <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border bg-white p-5 shadow-sm">
                        <p className="text-sm text-slate-500">
                            Total Attendance
                        </p>
                        <h2 className="mt-2 text-3xl font-bold text-slate-800">
                            {records.length}
                        </h2>
                    </div>

                    <div className="rounded-xl border bg-white p-5 shadow-sm">
                        <p className="text-sm text-slate-500">
                            Present
                        </p>
                        <h2 className="mt-2 text-3xl font-bold text-green-600">
                            {presentCount}
                        </h2>
                    </div>

                    <div className="rounded-xl border bg-white p-5 shadow-sm">
                        <p className="text-sm text-slate-500">
                            Late
                        </p>
                        <h2 className="mt-2 text-3xl font-bold text-orange-500">
                            {lateCount}
                        </h2>
                    </div>
                </div>

                <div className="rounded-xl border bg-white p-6 shadow-sm">
                    <h2 className="mb-5 text-xl font-semibold text-slate-800">
                        Mark Student Attendance
                    </h2>

                    <form
                        onSubmit={handleSubmit}
                        className="grid gap-4 md:grid-cols-2"
                    >
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Enrollment ID
                            </label>
                            <input
                                value={enrollmentId}
                                onChange={(e) =>
                                    setEnrollmentId(e.target.value)
                                }
                                placeholder="Enter student enrollment UUID"
                                required
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Attendance Status
                            </label>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
                            >
                                <option value="PRESENT">Present</option>
                                <option value="LATE">Late</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Remarks
                            </label>
                            <input
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                placeholder="Optional remarks"
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                                {isSaving
                                    ? "Saving..."
                                    : "Mark Attendance"}
                            </button>
                        </div>
                    </form>
                </div>

                <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
                    <div className="border-b p-5">
                        <h2 className="text-xl font-semibold text-slate-800">
                            Attendance Records
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Records for {selectedDate}
                        </p>
                    </div>

                    {isLoading ? (
                        <p className="p-8 text-center text-slate-500">
                            Loading attendance...
                        </p>
                    ) : isError ? (
                        <p className="p-8 text-center text-red-600">
                            Failed to load attendance records.
                        </p>
                    ) : records.length === 0 ? (
                        <p className="p-8 text-center text-slate-500">
                            No attendance records found for this date.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-slate-600">
                                    <tr>
                                        <th className="px-5 py-4">Enrollment ID</th>
                                        <th className="px-5 py-4">Date</th>
                                        <th className="px-5 py-4">Status</th>
                                        <th className="px-5 py-4">Remarks</th>
                                        <th className="px-5 py-4">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {records.map((record) => (
                                        <tr key={record.id}>
                                            <td className="px-5 py-4 font-medium text-slate-700">
                                                {record.enrollmentId}
                                            </td>
                                            <td className="px-5 py-4 text-slate-600">
                                                {record.attendanceDate}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${record.status === "PRESENT"
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-orange-100 text-orange-700"
                                                        }`}
                                                >
                                                    {record.status}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-slate-600">
                                                {record.remarks || "-"}
                                            </td>
                                            <td className="px-5 py-4">
                                                <select
                                                    value={record.status}
                                                    onChange={(e) =>
                                                        handleStatusUpdate(
                                                            record.id,
                                                            e.target.value
                                                        )
                                                    }
                                                    className="rounded-lg border border-slate-300 bg-white px-3 py-2"
                                                >
                                                    <option value="PRESENT">
                                                        Present
                                                    </option>
                                                    <option value="LATE">
                                                        Late
                                                    </option>
                                                </select>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
