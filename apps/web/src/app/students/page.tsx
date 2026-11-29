"use client";

import { useState } from "react";
import {
    useGetStudentsQuery,
    useCreateStudentMutation,
    useGetClassesQuery,
    useGetSectionsQuery,
} from "@/lib/api";
export default function StudentsPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [form, setForm] = useState({
        admissionNumber: "",
        firstName: "",
        lastName: "",
        dateOfBirth: "",
        gender: "",
        email: "",
        phone: "",
        address: "",
        classId: "",
        sectionId: "",
    });

    const { data, isLoading, error } = useGetStudentsQuery();
    const { data: classesData, isLoading: isClassesLoading } = useGetClassesQuery();

    const { data: sectionsData, isLoading: isSectionsLoading } =
        useGetSectionsQuery(form.classId, {
            skip: !form.classId,
        });

    const classes = Array.isArray(classesData?.data) ? classesData.data : [];
    const sections = Array.isArray(sectionsData?.data) ? sectionsData.data : [];

    const [createStudent, { isLoading: isSaving }] = useCreateStudentMutation();

    const students = Array.isArray(data?.data) ? data.data : [];
    const activeStudents = students.filter((student: any) => (student.status || "ACTIVE") === "ACTIVE");
    const inactiveStudents = students.filter((student: any) => student.status === "INACTIVE");

    const filteredStudents = students.filter((student: any) => {
        const fullName = `${student.firstName || ""} ${student.lastName || ""}`.toLowerCase();
        const searchText = search.toLowerCase();
        const matchesSearch =
            fullName.includes(searchText) ||
            (student.admissionNumber || "").toLowerCase().includes(searchText);
        const matchesStatus = statusFilter === "ALL" || (student.status || "ACTIVE") === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const handleChange = (e: any) => {
        setForm((previous) => ({ ...previous, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e: any) => {
        e.preventDefault();
        try {
            const payload = {
                admissionNumber: form.admissionNumber.trim(),
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                dateOfBirth: form.dateOfBirth || undefined,
                gender: form.gender,
                email: form.email.trim() || undefined,
                phone: form.phone.trim() || undefined,
                address: form.address.trim() || undefined,
                classId: form.classId,
                sectionId: form.sectionId,
            };
            await createStudent(payload).unwrap();
            setIsModalOpen(false);
            setForm({
                admissionNumber: "",
                firstName: "",
                lastName: "",
                dateOfBirth: "",
                gender: "",
                email: "",
                phone: "",
                address: "",
                classId: "",
                sectionId: "",
            });
        } catch (err) {
            console.error("Create student failed:", err);
            alert("Student could not be saved. Please check required fields and try again.");
        }
    };

    const inputClass =
        "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100";

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-800">Students</h1>
                    <p className="mt-1 text-sm text-slate-500">Manage student records, admissions and student information.</p>
                </div>
                <button onClick={() => setIsModalOpen(true)} className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-100 transition hover:bg-blue-700">
                    <span className="text-lg">+</span> Add Student
                </button>
            </div>

            {/* Statistics */}
            <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    { title: "Total Students", count: students.length, icon: "👥", color: "bg-blue-100 text-blue-600", note: "All registered students" },
                    { title: "Active Students", count: activeStudents.length, icon: "✓", color: "bg-emerald-100 text-emerald-600", note: "Currently enrolled" },
                    { title: "New Admissions", count: "—", icon: "↗", color: "bg-violet-100 text-violet-600", note: "Admission tracking" },
                    { title: "Inactive Students", count: inactiveStudents.length, icon: "◷", color: "bg-amber-100 text-amber-600", note: "Inactive records" },
                ].map((card) => (
                    <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">{card.title}</p>
                                <h2 className="mt-3 text-3xl font-bold text-slate-800">{card.count}</h2>
                            </div>
                            <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl ${card.color}`}><span>{card.icon}</span></div>
                        </div>
                        <p className="mt-4 text-xs text-slate-400">{card.note}</p>
                    </div>
                ))}
            </div>

            {/* Directory */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-5 md:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-800">Student Directory</h2>
                            <p className="mt-1 text-sm text-slate-500">View and manage all student records.</p>
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
                                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search students..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white sm:w-64" />
                            </div>
                            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-500">
                                <option value="ALL">All Status</option>
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left">
                        <thead>
                            <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                <th className="px-6 py-4">Admission No.</th>
                                <th className="px-6 py-4">Student</th>
                                <th className="px-6 py-4">Class</th>
                                <th className="px-6 py-4">Section</th>
                                <th className="px-6 py-4">Gender</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-500">Loading students...</td></tr>
                            ) : error ? (
                                <tr><td colSpan={7} className="px-6 py-12 text-center text-red-500">Unable to load students. Please login and retry.</td></tr>
                            ) : filteredStudents.length > 0 ? (
                                filteredStudents.map((student: any) => (
                                    <tr key={student.id} className="border-t border-slate-100 transition hover:bg-slate-50">
                                        <td className="px-6 py-4 text-sm font-medium text-slate-700">{student.admissionNumber}</td>
                                        <td className="px-6 py-4"><p className="text-sm font-semibold text-slate-800">{student.firstName} {student.lastName}</p></td>
                                        <td className="px-6 py-4 text-sm text-slate-600">{student.className || "-"}</td>
                                        <td className="px-6 py-4 text-sm text-slate-600">{student.sectionName || "-"}</td>
                                        <td className="px-6 py-4 text-sm text-slate-600">{student.gender || "-"}</td>
                                        <td className="px-6 py-4">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${(student.status || "ACTIVE") === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{student.status || "ACTIVE"}</span>
                                        </td>
                                        <td className="px-6 py-4 text-right"><button className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">View</button></td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan={7} className="px-6 py-20 text-center">
                                    <div className="flex flex-col items-center">
                                        <div className="mb-4 text-4xl">👨‍🎓</div>
                                        <h3 className="text-base font-semibold text-slate-700">No students found</h3>
                                        <p className="mt-2 text-sm text-slate-400">Student records will appear here once added.</p>
                                        <button onClick={() => setIsModalOpen(true)} className="mt-5 rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-600 hover:bg-blue-100">+ Add your first student</button>
                                    </div>
                                </td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-slate-500">Showing {filteredStudents.length} of {students.length} students</p>
                    <div className="flex items-center gap-2">
                        <button disabled className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-400 disabled:cursor-not-allowed">Previous</button>
                        <button disabled className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-400 disabled:cursor-not-allowed">Next</button>
                    </div>
                </div>
            </div>

            {/* Add Student Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-5">
                            <div><h2 className="text-xl font-semibold text-slate-800">Add New Student</h2><p className="mt-1 text-sm text-slate-500">Fill in the student information below.</p></div>
                            <button type="button" onClick={() => setIsModalOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"><span className="text-2xl">&times;</span></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="max-h-[75vh] overflow-y-auto px-6 py-6 space-y-6">
                                <div>
                                    <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-blue-600">Personal Information</h3>
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-slate-700">
                                            Class *
                                        </label>

                                        <select
                                            name="classId"
                                            value={form.classId}
                                            onChange={(e) =>
                                                setForm((previous) => ({
                                                    ...previous,
                                                    classId: e.target.value,
                                                    sectionId: "",
                                                }))
                                            }
                                            required
                                            className={inputClass}
                                        >
                                            <option value="">
                                                {isClassesLoading ? "Loading classes..." : "Select class"}
                                            </option>

                                            {classes.map((item: any) => (
                                                <option key={item.id} value={item.id}>
                                                    {item.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-slate-700">
                                            Section *
                                        </label>

                                        <select
                                            name="sectionId"
                                            value={form.sectionId}
                                            onChange={handleChange}
                                            required
                                            disabled={!form.classId || isSectionsLoading}
                                            className={inputClass}
                                        >
                                            <option value="">
                                                {!form.classId
                                                    ? "Select class first"
                                                    : isSectionsLoading
                                                        ? "Loading sections..."
                                                        : "Select section"}
                                            </option>

                                            {sections.map((item: any) => (
                                                <option key={item.id} value={item.id}>
                                                    {item.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                        <div><label className="mb-2 block text-sm font-medium text-slate-700">Admission Number *</label><input name="admissionNumber" value={form.admissionNumber} onChange={handleChange} required placeholder="Enter admission number" className={inputClass} /></div>
                                        <div><label className="mb-2 block text-sm font-medium text-slate-700">First Name *</label><input name="firstName" value={form.firstName} onChange={handleChange} required minLength={2} placeholder="Enter first name" className={inputClass} /></div>
                                        <div><label className="mb-2 block text-sm font-medium text-slate-700">Last Name *</label><input name="lastName" value={form.lastName} onChange={handleChange} required placeholder="Enter last name" className={inputClass} /></div>
                                        <div><label className="mb-2 block text-sm font-medium text-slate-700">Date of Birth</label><input name="dateOfBirth" value={form.dateOfBirth} onChange={handleChange} type="date" className={inputClass} /></div>
                                        <div><label className="mb-2 block text-sm font-medium text-slate-700">Gender *</label><select name="gender" value={form.gender} onChange={handleChange} required className={inputClass}><option value="">Select gender</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></select></div>
                                    </div>
                                </div>
                                <div>
                                    <h3 className="mb-4 border-t border-slate-100 pt-5 text-sm font-semibold uppercase tracking-wider text-blue-600">Contact Information</h3>
                                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                        <div><label className="mb-2 block text-sm font-medium text-slate-700">Phone</label><input name="phone" value={form.phone} onChange={handleChange} type="tel" placeholder="Enter phone number" className={inputClass} /></div>
                                        <div><label className="mb-2 block text-sm font-medium text-slate-700">Email</label><input name="email" value={form.email} onChange={handleChange} type="email" placeholder="Enter email address" className={inputClass} /></div>
                                        <div className="md:col-span-2"><label className="mb-2 block text-sm font-medium text-slate-700">Address</label><textarea name="address" value={form.address} onChange={handleChange} rows={3} placeholder="Enter complete address" className={`${inputClass} resize-none`} /></div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100">Cancel</button>
                                <button type="submit" disabled={isSaving} className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60">{isSaving ? "Saving..." : "Save Student"}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}




