"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    BookOpen,
    CalendarDays,
    ClipboardList,
    GraduationCap,
    Loader2,
    Pencil,
    Plus,
    Search,
    Trash2,
} from "lucide-react";

import {
    useCreateExamMutation,
    useCreateSubjectMutation,
    useDeleteExamMutation,
    useGetExamOptionsQuery,
    useGetExamsQuery,
    useUpdateExamMutation,
} from "@/lib/api";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";

type ExamStatus = "upcoming" | "ongoing" | "completed";

type AcademicSessionOption = {
    id: string;
    name: string;
    isCurrent: boolean;
};

type ClassOption = {
    id: string;
    name: string;
};

type SubjectOption = {
    id: string;
    name: string;
    code?: string | null;
};

type ExamOptions = {
    academicSessions: AcademicSessionOption[];
    classes: ClassOption[];
    subjects: SubjectOption[];
};

type ExamRecord = {
    id: string;
    name: string;
    description?: string | null;
    academicSessionId: string;
    academicSessionName: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    examDate: string;
    endDate: string;
    maxMarks: number;
    passingMarks: number;
    status: string;
    marksCount: number;
    createdAt: string;
    updatedAt: string;
};

type ExamForm = {
    name: string;
    academicSessionId: string;
    classId: string;
    subjectId: string;
    examDate: string;
    maxMarks: string;
    passingMarks: string;
    description: string;
    status: ExamStatus;
};

const emptyExamForm: ExamForm = {
    name: "",
    academicSessionId: "",
    classId: "",
    subjectId: "",
    examDate: "",
    maxMarks: "100",
    passingMarks: "33",
    description: "",
    status: "upcoming",
};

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

function formatDate(value: string): string {
    if (!value) {
        return "-";
    }

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function getStatusClass(status: string): string {
    if (status === "completed") {
        return "bg-emerald-100 text-emerald-700";
    }

    if (status === "ongoing") {
        return "bg-blue-100 text-blue-700";
    }

    return "bg-amber-100 text-amber-700";
}

export default function ExamsPage() {
    const {
        data: examsData,
        isLoading: isExamsLoading,
        isError: isExamsError,
        error: examsError,
    } = useGetExamsQuery();

    const {
        data: optionsData,
        isLoading: isOptionsLoading,
        isError: isOptionsError,
        error: optionsError,
    } = useGetExamOptionsQuery();

    const [createExam, { isLoading: isCreating }] =
        useCreateExamMutation();
    const [updateExam, { isLoading: isUpdating }] =
        useUpdateExamMutation();
    const [deleteExam, { isLoading: isDeleting }] =
        useDeleteExamMutation();
    const [createSubject, { isLoading: isCreatingSubject }] =
        useCreateSubjectMutation();

    const [isExamDialogOpen, setIsExamDialogOpen] = useState(false);
    const [isSubjectDialogOpen, setIsSubjectDialogOpen] = useState(false);
    const [editingExam, setEditingExam] = useState<ExamRecord | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ExamRecord | null>(
        null
    );
    const [form, setForm] = useState<ExamForm>(emptyExamForm);
    const [subjectForm, setSubjectForm] = useState({
        name: "",
        code: "",
        description: "",
    });
    const [search, setSearch] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [subjectError, setSubjectError] = useState("");

    const exams: ExamRecord[] = Array.isArray(examsData?.data)
        ? examsData.data
        : [];

    const options: ExamOptions = optionsData?.data ?? {
        academicSessions: [],
        classes: [],
        subjects: [],
    };

    useEffect(() => {
        if (!isExamDialogOpen || editingExam) {
            return;
        }

        const currentSession =
            options.academicSessions.find((session) => session.isCurrent) ??
            options.academicSessions[0];

        setForm((current) => ({
            ...current,
            academicSessionId:
                current.academicSessionId ||
                currentSession?.id ||
                "",
        }));
    }, [
        isExamDialogOpen,
        editingExam,
        options.academicSessions,
    ]);

    const filteredExams = exams.filter((exam) => {
        const query = search.trim().toLowerCase();

        if (!query) {
            return true;
        }

        return [
            exam.name,
            exam.className,
            exam.subjectName,
            exam.academicSessionName,
        ].some((value) => value.toLowerCase().includes(query));
    });

    const totalExams = exams.length;
    const upcomingExams = exams.filter(
        (exam) => exam.status === "upcoming"
    ).length;
    const ongoingExams = exams.filter(
        (exam) => exam.status === "ongoing"
    ).length;
    const completedExams = exams.filter(
        (exam) => exam.status === "completed"
    ).length;

    const isSaving = isCreating || isUpdating;
    const hasMarks = (editingExam?.marksCount ?? 0) > 0;

    const openCreateDialog = () => {
        setEditingExam(null);
        setForm(emptyExamForm);
        setError("");
        setMessage("");
        setIsExamDialogOpen(true);
    };

    const openEditDialog = (exam: ExamRecord) => {
        setEditingExam(exam);
        setForm({
            name: exam.name,
            academicSessionId: exam.academicSessionId,
            classId: exam.classId,
            subjectId: exam.subjectId,
            examDate: exam.examDate,
            maxMarks: String(exam.maxMarks),
            passingMarks: String(exam.passingMarks),
            description: exam.description ?? "",
            status: exam.status as ExamStatus,
        });
        setError("");
        setMessage("");
        setIsExamDialogOpen(true);
    };

    const handleExamDialogChange = (open: boolean) => {
        setIsExamDialogOpen(open);

        if (!open) {
            setEditingExam(null);
            setError("");
        }
    };

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        setError("");
        setMessage("");

        const maxMarks = Number(form.maxMarks);
        const passingMarks = Number(form.passingMarks);

        if (!form.name.trim()) {
            setError("Exam name is required.");
            return;
        }

        if (
            !form.academicSessionId ||
            !form.classId ||
            !form.subjectId
        ) {
            setError(
                "Academic session, class and subject are required."
            );
            return;
        }

        if (!form.examDate) {
            setError("Exam date is required.");
            return;
        }

        if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
            setError("Maximum marks must be greater than zero.");
            return;
        }

        if (
            !Number.isFinite(passingMarks) ||
            passingMarks < 0 ||
            passingMarks > maxMarks
        ) {
            setError(
                "Passing marks must be between zero and maximum marks."
            );
            return;
        }

        const payload = {
            name: form.name.trim(),
            academicSessionId: form.academicSessionId,
            classId: form.classId,
            subjectId: form.subjectId,
            examDate: form.examDate,
            maxMarks,
            passingMarks,
            description: form.description.trim() || undefined,
            status: form.status,
        };

        try {
            if (editingExam) {
                await updateExam({
                    id: editingExam.id,
                    body: payload,
                }).unwrap();
                setMessage("Exam updated successfully.");
            } else {
                await createExam(payload).unwrap();
                setMessage("Exam created successfully.");
            }

            setIsExamDialogOpen(false);
            setEditingExam(null);
        } catch (submitError: unknown) {
            setError(
                getApiErrorMessage(
                    submitError,
                    editingExam
                        ? "Failed to update exam."
                        : "Failed to create exam."
                )
            );
        }
    };

    const handleCreateSubject = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        setSubjectError("");

        if (!subjectForm.name.trim()) {
            setSubjectError("Subject name is required.");
            return;
        }

        try {
            const response = await createSubject({
                name: subjectForm.name.trim(),
                code: subjectForm.code.trim() || undefined,
                description:
                    subjectForm.description.trim() || undefined,
            }).unwrap();

            setMessage("Subject created successfully.");
            setIsSubjectDialogOpen(false);
            setSubjectForm({ name: "", code: "", description: "" });

            const subjectId = response?.data?.id;

            if (typeof subjectId === "string") {
                setForm((current) => ({
                    ...current,
                    subjectId,
                }));
            }
        } catch (subjectSubmitError: unknown) {
            setSubjectError(
                getApiErrorMessage(
                    subjectSubmitError,
                    "Failed to create subject."
                )
            );
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) {
            return;
        }

        setError("");
        setMessage("");

        try {
            await deleteExam(deleteTarget.id).unwrap();
            setMessage("Exam deleted successfully.");
            setDeleteTarget(null);
        } catch (deleteError: unknown) {
            setError(
                getApiErrorMessage(deleteError, "Failed to delete exam.")
            );
        }
    };

    return (
        <div className="bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800">
                            Exams Management
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Create and manage class and subject exams.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline">
                            <Link href="/marks">
                                <ClipboardList className="size-4" />
                                Marks &amp; Results
                            </Link>
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setSubjectError("");
                                setIsSubjectDialogOpen(true);
                            }}
                        >
                            <BookOpen className="size-4" />
                            Add Subject
                        </Button>
                        <Button type="button" onClick={openCreateDialog}>
                            <Plus className="size-4" />
                            Create Exam
                        </Button>
                    </div>
                </div>

                {message && (
                    <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {message}
                    </div>
                )}

                {error && !isExamDialogOpen && (
                    <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {isExamsError && (
                    <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {getApiErrorMessage(
                            examsError,
                            "Failed to load exams."
                        )}
                    </div>
                )}

                {isOptionsError && (
                    <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                        {getApiErrorMessage(
                            optionsError,
                            "Failed to load exam options."
                        )}
                    </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <GraduationCap className="size-4" />
                                Total Exams
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-slate-900">
                                {totalExams}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <CalendarDays className="size-4" />
                                Upcoming
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-amber-600">
                                {upcomingExams}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <ClipboardList className="size-4" />
                                Ongoing
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-blue-600">
                                {ongoingExams}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <BookOpen className="size-4" />
                                Completed
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-emerald-600">
                                {completedExams}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="rounded-xl border bg-white p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">
                                Exam Schedule
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                {filteredExams.length} exam
                                {filteredExams.length === 1 ? "" : "s"}{" "}
                                shown
                            </p>
                        </div>

                        <div className="relative w-full sm:max-w-xs">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search exams..."
                                className="pl-9"
                            />
                        </div>
                    </div>

                    {isExamsLoading ? (
                        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                            <Loader2 className="size-4 animate-spin" />
                            Loading exams...
                        </div>
                    ) : (
                        <div className="mt-4">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Exam</TableHead>
                                        <TableHead>Class</TableHead>
                                        <TableHead>Subject</TableHead>
                                        <TableHead>Session</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Marks</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">
                                            Actions
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredExams.map((exam) => (
                                        <TableRow key={exam.id}>
                                            <TableCell>
                                                <div className="font-medium text-slate-900">
                                                    {exam.name}
                                                </div>
                                                {exam.description && (
                                                    <div className="mt-1 max-w-xs truncate text-xs text-slate-500">
                                                        {exam.description}
                                                    </div>
                                                )}
                                                <div className="mt-1 text-xs text-slate-400">
                                                    {exam.marksCount} mark
                                                    {exam.marksCount === 1
                                                        ? ""
                                                        : "s"}{" "}
                                                    entered
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {exam.className}
                                            </TableCell>
                                            <TableCell>
                                                {exam.subjectName}
                                            </TableCell>
                                            <TableCell>
                                                {exam.academicSessionName}
                                            </TableCell>
                                            <TableCell>
                                                {formatDate(exam.examDate)}
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm">
                                                    Max{" "}
                                                    {Number(
                                                        exam.maxMarks
                                                    ).toFixed(2)}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    Pass{" "}
                                                    {Number(
                                                        exam.passingMarks
                                                    ).toFixed(2)}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="secondary"
                                                    className={getStatusClass(
                                                        exam.status
                                                    )}
                                                >
                                                    {exam.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        variant="outline"
                                                    >
                                                        <Link
                                                            href={`/marks?examId=${exam.id}`}
                                                        >
                                                            Marks
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="icon-sm"
                                                        variant="outline"
                                                        aria-label={`Edit ${exam.name}`}
                                                        onClick={() =>
                                                            openEditDialog(
                                                                exam
                                                            )
                                                        }
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="icon-sm"
                                                        variant="destructive"
                                                        aria-label={`Delete ${exam.name}`}
                                                        onClick={() =>
                                                            setDeleteTarget(
                                                                exam
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}

                                    {filteredExams.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={8}
                                                className="py-12 text-center text-slate-500"
                                            >
                                                {exams.length === 0
                                                    ? "No exams yet. Create your first exam to get started."
                                                    : "No exams match your search."}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </div>
            </div>

            <Dialog
                open={isExamDialogOpen}
                onOpenChange={handleExamDialogChange}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editingExam
                                ? "Edit Exam"
                                : "Create Exam"}
                        </DialogTitle>
                        <DialogDescription>
                            {editingExam
                                ? "Update the exam details below."
                                : "Add a class and subject exam for an academic session."}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="examName">
                                Exam Name *
                            </Label>
                            <Input
                                id="examName"
                                value={form.name}
                                onChange={(event) =>
                                    setForm((current) => ({
                                        ...current,
                                        name: event.target.value,
                                    }))
                                }
                                placeholder="e.g. Midterm Mathematics"
                                required
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label>Academic Session *</Label>
                                <Select
                                    value={form.academicSessionId}
                                    onValueChange={(value) =>
                                        setForm((current) => ({
                                            ...current,
                                            academicSessionId: value,
                                        }))
                                    }
                                    disabled={hasMarks}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select session" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.academicSessions.map(
                                            (session) => (
                                                <SelectItem
                                                    key={session.id}
                                                    value={session.id}
                                                >
                                                    {session.name}
                                                    {session.isCurrent
                                                        ? " (Current)"
                                                        : ""}
                                                </SelectItem>
                                            )
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Class *</Label>
                                <Select
                                    value={form.classId}
                                    onValueChange={(value) =>
                                        setForm((current) => ({
                                            ...current,
                                            classId: value,
                                        }))
                                    }
                                    disabled={hasMarks}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select class" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.classes.map((item) => (
                                            <SelectItem
                                                key={item.id}
                                                value={item.id}
                                            >
                                                {item.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Subject *</Label>
                            <Select
                                value={form.subjectId}
                                onValueChange={(value) =>
                                    setForm((current) => ({
                                        ...current,
                                        subjectId: value,
                                    }))
                                }
                                disabled={hasMarks}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select subject" />
                                </SelectTrigger>
                                <SelectContent>
                                    {options.subjects.map((subject) => (
                                        <SelectItem
                                            key={subject.id}
                                            value={subject.id}
                                        >
                                            {subject.name}
                                            {subject.code
                                                ? ` (${subject.code})`
                                                : ""}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {!isOptionsLoading &&
                                options.subjects.length === 0 && (
                                    <p className="text-xs text-amber-600">
                                        No subjects found. Use the
                                        &quot;Add Subject&quot; button
                                        above before creating an exam.
                                    </p>
                                )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-2">
                                <Label htmlFor="examDate">
                                    Exam Date *
                                </Label>
                                <Input
                                    id="examDate"
                                    type="date"
                                    value={form.examDate}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            examDate:
                                                event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="maxMarks">
                                    Maximum Marks *
                                </Label>
                                <Input
                                    id="maxMarks"
                                    type="number"
                                    min="0.01"
                                    max="9999.99"
                                    step="0.01"
                                    value={form.maxMarks}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            maxMarks:
                                                event.target.value,
                                        }))
                                    }
                                    disabled={hasMarks}
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="passingMarks">
                                    Passing Marks *
                                </Label>
                                <Input
                                    id="passingMarks"
                                    type="number"
                                    min="0"
                                    max="9999.99"
                                    step="0.01"
                                    value={form.passingMarks}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            passingMarks:
                                                event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Status</Label>
                            <Select
                                value={form.status}
                                onValueChange={(value) =>
                                    setForm((current) => ({
                                        ...current,
                                        status: value as ExamStatus,
                                    }))
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="upcoming">
                                        Upcoming
                                    </SelectItem>
                                    <SelectItem value="ongoing">
                                        Ongoing
                                    </SelectItem>
                                    <SelectItem value="completed">
                                        Completed
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="examDescription">
                                Description
                            </Label>
                            <Textarea
                                id="examDescription"
                                value={form.description}
                                onChange={(event) =>
                                    setForm((current) => ({
                                        ...current,
                                        description:
                                            event.target.value,
                                    }))
                                }
                                placeholder="Optional exam notes"
                            />
                        </div>

                        {hasMarks && (
                            <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                                Session, class, subject and maximum
                                marks are locked because marks have
                                already been entered for this exam.
                            </div>
                        )}

                        {error && (
                            <p className="text-sm text-red-600">
                                {error}
                            </p>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                    handleExamDialogChange(false)
                                }
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSaving}>
                                {isSaving && (
                                    <Loader2 className="size-4 animate-spin" />
                                )}
                                {editingExam
                                    ? "Save Changes"
                                    : "Create Exam"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={isSubjectDialogOpen}
                onOpenChange={(open) => {
                    setIsSubjectDialogOpen(open);

                    if (!open) {
                        setSubjectError("");
                    }
                }}
            >
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Add Subject</DialogTitle>
                        <DialogDescription>
                            Create a subject using the existing
                            subjects table.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleCreateSubject}
                        className="space-y-4"
                    >
                        <div className="space-y-2">
                            <Label htmlFor="subjectName">
                                Subject Name *
                            </Label>
                            <Input
                                id="subjectName"
                                value={subjectForm.name}
                                onChange={(event) =>
                                    setSubjectForm((current) => ({
                                        ...current,
                                        name: event.target.value,
                                    }))
                                }
                                placeholder="e.g. Mathematics"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="subjectCode">
                                Subject Code
                            </Label>
                            <Input
                                id="subjectCode"
                                value={subjectForm.code}
                                onChange={(event) =>
                                    setSubjectForm((current) => ({
                                        ...current,
                                        code: event.target.value,
                                    }))
                                }
                                placeholder="e.g. MATH"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="subjectDescription">
                                Description
                            </Label>
                            <Textarea
                                id="subjectDescription"
                                value={subjectForm.description}
                                onChange={(event) =>
                                    setSubjectForm((current) => ({
                                        ...current,
                                        description:
                                            event.target.value,
                                    }))
                                }
                                placeholder="Optional subject notes"
                            />
                        </div>

                        {subjectError && (
                            <p className="text-sm text-red-600">
                                {subjectError}
                            </p>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                    setIsSubjectDialogOpen(false)
                                }
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isCreatingSubject}
                            >
                                {isCreatingSubject && (
                                    <Loader2 className="size-4 animate-spin" />
                                )}
                                Create Subject
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeleteTarget(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete Exam</DialogTitle>
                        <DialogDescription>
                            Delete{" "}
                            <span className="font-medium text-slate-700">
                                {deleteTarget?.name}
                            </span>
                            ? This will also delete all marks entered
                            for this exam. This action cannot be
                            undone.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteTarget(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={isDeleting}
                        >
                            {isDeleting && (
                                <Loader2 className="size-4 animate-spin" />
                            )}
                            Delete Exam
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
