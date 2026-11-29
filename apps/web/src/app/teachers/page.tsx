"use client";

import { useState } from "react";
import {
    useGetTeachersQuery,
    useCreateTeacherMutation,
    useUpdateTeacherMutation,
} from "@/lib/api";

type Teacher = {
    employees: {
        id: string;
        employeeNumber: string;
        firstName: string;
        lastName: string | null;
        email: string | null;
        phone: string;
        designation: string;
        joiningDate: string;
        isActive: boolean;
    };
    teacher_profiles: {
        qualification: string | null;
        specialization: string | null;
        experienceYears: number | null;
        bio: string | null;
    } | null;
};

const initialForm = {
    employeeNumber: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    designation: "Teacher",
    joiningDate: "",
    qualification: "",
    specialization: "",
    experienceYears: 0,
    bio: "",
};

export default function TeachersPage() {
    const { data, isLoading, isError } = useGetTeachersQuery();
    const [createTeacher, { isLoading: isCreating }] =
        useCreateTeacherMutation();
    const [updateTeacher, { isLoading: isUpdating }] =
        useUpdateTeacherMutation();

    const [search, setSearch] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState("");

    const teachers: Teacher[] = data?.data ?? [];

    const filteredTeachers = teachers.filter((teacher) => {
        const employee = teacher.employees;
        const searchText = search.toLowerCase();

        return (
            employee.firstName.toLowerCase().includes(searchText) ||
            (employee.lastName ?? "").toLowerCase().includes(searchText) ||
            employee.employeeNumber.toLowerCase().includes(searchText) ||
            (employee.email ?? "").toLowerCase().includes(searchText) ||
            employee.designation.toLowerCase().includes(searchText)
        );
    });

    const activeCount = teachers.filter(
        (teacher) => teacher.employees.isActive
    ).length;

    const openAddModal = () => {
        setEditingId(null);
        setForm(initialForm);
        setError("");
        setIsModalOpen(true);
    };

    const openEditModal = (teacher: Teacher) => {
        const employee = teacher.employees;
        const profile = teacher.teacher_profiles;

        setEditingId(employee.id);
        setForm({
            employeeNumber: employee.employeeNumber,
            firstName: employee.firstName,
            lastName: employee.lastName ?? "",
            email: employee.email ?? "",
            phone: employee.phone,
            designation: employee.designation,
            joiningDate: employee.joiningDate,
            qualification: profile?.qualification ?? "",
            specialization: profile?.specialization ?? "",
            experienceYears: profile?.experienceYears ?? 0,
            bio: profile?.bio ?? "",
        });

        setError("");
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        try {
            if (editingId) {
                const { employeeNumber, joiningDate, ...updateData } = form;

                await updateTeacher({
                    id: editingId,
                    body: updateData,
                }).unwrap();
            } else {
                await createTeacher(form).unwrap();
            }

            setIsModalOpen(false);
            setForm(initialForm);
            setEditingId(null);
        } catch {
            setError("Unable to save teacher. Please check your information.");
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">

            {/* Header */}
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-800">
                        Teachers
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage teacher profiles, staff details and qualifications.
                    </p>
                </div>

                <button
                    onClick={openAddModal}
                    className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-100 transition hover:bg-blue-700"
                >
                    <span className="text-lg">+</span>
                    Add Teacher
                </button>
            </div>

            {/* Statistics */}
            <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                Total Teachers
                            </p>
                            <h2 className="mt-3 text-3xl font-bold text-slate-800">
                                {teachers.length}
                            </h2>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-xl text-blue-600">
                            👨‍🏫
                        </div>
                    </div>
                    <p className="mt-4 text-xs text-slate-400">
                        Registered teaching staff
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                Active Teachers
                            </p>
                            <h2 className="mt-3 text-3xl font-bold text-slate-800">
                                {activeCount}
                            </h2>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-xl text-emerald-600">
                            ✓
                        </div>
                    </div>
                    <p className="mt-4 text-xs text-slate-400">
                        Currently active staff
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                Specializations
                            </p>
                            <h2 className="mt-3 text-3xl font-bold text-slate-800">
                                {
                                    new Set(
                                        teachers
                                            .map(
                                                (t) =>
                                                    t.teacher_profiles?.specialization
                                            )
                                            .filter(Boolean)
                                    ).size
                                }
                            </h2>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-xl text-violet-600">
                            📚
                        </div>
                    </div>
                    <p className="mt-4 text-xs text-slate-400">
                        Unique subject specializations
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                Inactive Teachers
                            </p>
                            <h2 className="mt-3 text-3xl font-bold text-slate-800">
                                {teachers.length - activeCount}
                            </h2>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-xl text-amber-600">
                            ◷
                        </div>
                    </div>
                    <p className="mt-4 text-xs text-slate-400">
                        Inactive staff records
                    </p>
                </div>
            </div>

            {/* Teacher Directory */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                <div className="border-b border-slate-200 p-5 md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-800">
                                Teacher Directory
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                View and manage your teaching staff.
                            </p>
                        </div>

                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                                ⌕
                            </span>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search teachers..."
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white sm:w-64"
                            />
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left">
                        <thead>
                            <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                <th className="px-6 py-4">Employee No.</th>
                                <th className="px-6 py-4">Teacher</th>
                                <th className="px-6 py-4">Designation</th>
                                <th className="px-6 py-4">Specialization</th>
                                <th className="px-6 py-4">Experience</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-20 text-center text-slate-500">
                                        Loading teachers...
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-20 text-center text-red-500">
                                        Failed to load teachers.
                                    </td>
                                </tr>
                            ) : filteredTeachers.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-20">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-3xl">
                                                👨‍🏫
                                            </div>
                                            <h3 className="text-base font-semibold text-slate-700">
                                                No teachers found
                                            </h3>
                                            <p className="mt-2 max-w-sm text-center text-sm text-slate-400">
                                                Teachers will appear here once staff records are added.
                                            </p>
                                            <button
                                                onClick={openAddModal}
                                                className="mt-5 rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-100"
                                            >
                                                + Add your first teacher
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredTeachers.map((teacher) => {
                                    const employee = teacher.employees;
                                    const profile = teacher.teacher_profiles;

                                    return (
                                        <tr
                                            key={employee.id}
                                            className="transition hover:bg-slate-50"
                                        >
                                            <td className="px-6 py-4 text-sm font-medium text-slate-700">
                                                {employee.employeeNumber}
                                            </td>

                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                                                        {employee.firstName.charAt(0)}
                                                        {(employee.lastName ?? "").charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-slate-800">
                                                            {employee.firstName} {employee.lastName}
                                                        </p>
                                                        <p className="text-xs text-slate-400">
                                                            {employee.email || employee.phone}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-6 py-4 text-sm text-slate-600">
                                                {employee.designation}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-slate-600">
                                                {profile?.specialization || "—"}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-slate-600">
                                                {profile?.experienceYears ?? 0} years
                                            </td>

                                            <td className="px-6 py-4">
                                                <span
                                                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${employee.isActive
                                                            ? "bg-emerald-50 text-emerald-700"
                                                            : "bg-amber-50 text-amber-700"
                                                        }`}
                                                >
                                                    {employee.isActive ? "Active" : "Inactive"}
                                                </span>
                                            </td>

                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => openEditModal(teacher)}
                                                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-50"
                                                >
                                                    Edit
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="border-t border-slate-200 px-5 py-4">
                    <p className="text-sm text-slate-500">
                        Showing {filteredTeachers.length} of {teachers.length} teachers
                    </p>
                </div>
            </div>

            {/* Add/Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">

                        {/* Modal Header */}
                        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-5">
                            <div>
                                <h2 className="text-xl font-semibold text-slate-800">
                                    {editingId ? "Edit Teacher" : "Add New Teacher"}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Enter teacher and professional information.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200"
                            >
                                <span className="text-2xl">&times;</span>
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="max-h-[75vh] overflow-y-auto px-6 py-6">
                            <form onSubmit={handleSubmit} className="space-y-6">

                                {/* Employee Information */}
                                <div>
                                    <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-blue-600">
                                        Employee Information
                                    </h3>

                                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                        {[
                                            ["employeeNumber", "Employee Number"],
                                            ["firstName", "First Name"],
                                            ["lastName", "Last Name"],
                                            ["email", "Email"],
                                            ["phone", "Phone"],
                                            ["designation", "Designation"],
                                        ].map(([key, label]) => (
                                            <div key={key}>
                                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                                    {label}
                                                    {["employeeNumber", "firstName", "phone", "designation"].includes(key) && !editingId && " *"}
                                                </label>
                                                <input
                                                    required={["employeeNumber", "firstName", "phone", "designation"].includes(key) && !editingId}
                                                    type={key === "email" ? "email" : "text"}
                                                    value={form[key as keyof typeof form] as string | number}
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            [key]: e.target.value,
                                                        })
                                                    }
                                                    disabled={editingId !== null && key === "employeeNumber"}
                                                    placeholder={`Enter ${label.toLowerCase()}`}
                                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                                                />
                                            </div>
                                        ))}

                                        {!editingId && (
                                            <div>
                                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                                    Joining Date *
                                                </label>
                                                <input
                                                    type="date"
                                                    required
                                                    value={form.joiningDate}
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            joiningDate: e.target.value,
                                                        })
                                                    }
                                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:bg-white"
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Professional Information */}
                                <div>
                                    <h3 className="mb-4 border-t border-slate-100 pt-5 text-sm font-semibold uppercase tracking-wider text-blue-600">
                                        Professional Information
                                    </h3>

                                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                        <div>
                                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                                Qualification
                                            </label>
                                            <input
                                                value={form.qualification}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        qualification: e.target.value,
                                                    })
                                                }
                                                placeholder="e.g. M.Sc, B.Ed"
                                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                                Specialization
                                            </label>
                                            <input
                                                value={form.specialization}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        specialization: e.target.value,
                                                    })
                                                }
                                                placeholder="e.g. Mathematics"
                                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                                Experience (Years)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={form.experienceYears}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        experienceYears: Number(e.target.value),
                                                    })
                                                }
                                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                                            />
                                        </div>

                                        <div className="md:col-span-2">
                                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                                Bio
                                            </label>
                                            <textarea
                                                rows={3}
                                                value={form.bio}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        bio: e.target.value,
                                                    })
                                                }
                                                placeholder="Teacher profile description..."
                                                className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {error && (
                                    <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                        {error}
                                    </p>
                                )}

                                {/* Modal Footer */}
                                <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={isCreating || isUpdating}
                                        className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isCreating || isUpdating
                                            ? "Saving..."
                                            : editingId
                                                ? "Update Teacher"
                                                : "Save Teacher"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}