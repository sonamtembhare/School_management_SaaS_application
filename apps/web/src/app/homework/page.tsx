"use client";

import { useEffect, useMemo, useState } from "react";
import {
    BookOpenCheck,
    CheckCircle2,
    Clock,
    Eye,
    FileText,
    Loader2,
    Paperclip,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
} from "lucide-react";

import {
    useCreateHomeworkMutation,
    useDeleteHomeworkMutation,
    useGetHomeworkByIdQuery,
    useGetHomeworkOptionsQuery,
    useGetHomeworkQuery,
    useUpdateHomeworkMutation,
    type HomeworkQueryParams,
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

type HomeworkStatus = "draft" | "published";

type AcademicSessionOption = {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
};

type ClassOption = {
    id: string;
    name: string;
    numericValue: number | null;
};

type SectionOption = {
    id: string;
    classId: string;
    academicSessionId: string;
    name: string;
    capacity: number;
};

type SubjectOption = {
    id: string;
    name: string;
    code?: string | null;
};

type EmployeeOption = {
    id: string;
    employeeNumber: string;
    firstName: string;
    lastName: string | null;
    designation: string;
    isActive: boolean;
};

type HomeworkOptions = {
    academicSessions: AcademicSessionOption[];
    classes: ClassOption[];
    sections: SectionOption[];
    subjects: SubjectOption[];
    employees: EmployeeOption[];
};

type HomeworkRecord = {
    id: string;
    academicSessionId: string;
    academicSessionName: string;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    subjectId: string;
    subjectName: string;
    assignedBy: string;
    assignedByName: string;
    assignedByEmployeeNumber: string;
    title: string;
    description?: string | null;
    assignedDate: string;
    dueDate: string;
    attachmentUrl?: string | null;
    status: string;
    createdAt: string;
    updatedAt: string;
};

type HomeworkForm = {
    title: string;
    academicSessionId: string;
    classId: string;
    sectionId: string;
    subjectId: string;
    assignedBy: string;
    assignedDate: string;
    dueDate: string;
    attachmentUrl: string;
    description: string;
    status: HomeworkStatus;
};

type HomeworkFilters = {
    classId: string;
    sectionId: string;
    subjectId: string;
    date: string;
};

const emptyHomeworkForm: HomeworkForm = {
    title: "",
    academicSessionId: "",
    classId: "",
    sectionId: "",
    subjectId: "",
    assignedBy: "",
    assignedDate: "",
    dueDate: "",
    attachmentUrl: "",
    description: "",
    status: "published",
};

const emptyFilters: HomeworkFilters = {
    classId: "all",
    sectionId: "all",
    subjectId: "all",
    date: "",
};

const emptyOptions: HomeworkOptions = {
    academicSessions: [],
    classes: [],
    sections: [],
    subjects: [],
    employees: [],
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

function todayString(): string {
    return new Date().toISOString().slice(0, 10);
}

function addDays(value: string, days: number): string {
    const date = new Date(`${value}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);
}

function getEmployeeName(employee: EmployeeOption): string {
    return [employee.firstName, employee.lastName]
        .filter(Boolean)
        .join(" ");
}

function getStatusClass(status: string): string {
    if (status === "published") {
        return "bg-emerald-100 text-emerald-700";
    }

    return "bg-amber-100 text-amber-700";
}

function isOverdue(record: HomeworkRecord): boolean {
    return record.status === "published" && record.dueDate < todayString();
}

function DetailItem({
    label,
    value,
}: {
    label: string;
    value: React.ReactNode;
}) {
    return (
        <div>
            <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">
                {label}
            </p>
            <div className="mt-1 text-sm text-slate-700">{value}</div>
        </div>
    );
}

export default function HomeworkPage() {
    const [filters, setFilters] =
        useState<HomeworkFilters>(emptyFilters);
    const [search, setSearch] = useState("");

    const queryParams = useMemo<HomeworkQueryParams>(() => {
        const params: HomeworkQueryParams = {};

        if (filters.classId !== "all") {
            params.classId = filters.classId;
        }

        if (filters.sectionId !== "all") {
            params.sectionId = filters.sectionId;
        }

        if (filters.subjectId !== "all") {
            params.subjectId = filters.subjectId;
        }

        if (filters.date) {
            params.date = filters.date;
        }

        return params;
    }, [filters]);

    const {
        data: homeworkData,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetHomeworkQuery(queryParams);

    const {
        data: optionsData,
        isLoading: isOptionsLoading,
        isError: isOptionsError,
        error: optionsError,
    } = useGetHomeworkOptionsQuery();

    const [createHomework, { isLoading: isCreating }] =
        useCreateHomeworkMutation();
    const [updateHomework, { isLoading: isUpdating }] =
        useUpdateHomeworkMutation();
    const [deleteHomework, { isLoading: isDeleting }] =
        useDeleteHomeworkMutation();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRecord, setEditingRecord] =
        useState<HomeworkRecord | null>(null);
    const [deleteTarget, setDeleteTarget] =
        useState<HomeworkRecord | null>(null);
    const [viewingRecord, setViewingRecord] =
        useState<HomeworkRecord | null>(null);
    const [form, setForm] = useState<HomeworkForm>(emptyHomeworkForm);
    const [formError, setFormError] = useState("");
    const [message, setMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const {
        data: detailData,
        isFetching: isDetailLoading,
        isError: isDetailError,
        error: detailError,
    } = useGetHomeworkByIdQuery(viewingRecord?.id ?? "", {
        skip: !viewingRecord,
    });

    const options: HomeworkOptions = optionsData?.data ?? emptyOptions;
    const records: HomeworkRecord[] = Array.isArray(homeworkData?.data)
        ? homeworkData.data
        : [];

    const classNames = useMemo(
        () =>
            new Map(
                options.classes.map((item) => [item.id, item.name])
            ),
        [options.classes]
    );

    const searchText = search.trim().toLowerCase();

    const filteredRecords = useMemo(
        () =>
            records.filter((record) => {
                if (!searchText) {
                    return true;
                }

                return [
                    record.title,
                    record.description ?? "",
                    record.className,
                    record.sectionName,
                    record.subjectName,
                    record.academicSessionName,
                    record.assignedByName,
                    record.status,
                ].some((value) =>
                    value.toLowerCase().includes(searchText)
                );
            }),
        [records, searchText]
    );

    const totalCount = records.length;
    const publishedCount = records.filter(
        (record) => record.status === "published"
    ).length;
    const draftCount = records.filter(
        (record) => record.status === "draft"
    ).length;
    const overdueCount = records.filter(isOverdue).length;

    const filterSections = useMemo(
        () =>
            options.sections.filter(
                (section) =>
                    filters.classId === "all" ||
                    section.classId === filters.classId
            ),
        [options.sections, filters.classId]
    );

    const formSections = useMemo(
        () =>
            options.sections.filter(
                (section) =>
                    (!form.classId ||
                        section.classId === form.classId) &&
                    (!form.academicSessionId ||
                        section.academicSessionId ===
                            form.academicSessionId)
            ),
        [options.sections, form.classId, form.academicSessionId]
    );

    const selectedFilterClass =
        filters.classId === "all"
            ? undefined
            : classNames.get(filters.classId);

    useEffect(() => {
        if (!isFormOpen || editingRecord) {
            return;
        }

        const currentSession =
            options.academicSessions.find(
                (session) => session.isCurrent
            ) ?? options.academicSessions[0];

        if (currentSession && !form.academicSessionId) {
            setForm((current) => ({
                ...current,
                academicSessionId: currentSession.id,
            }));
        }
    }, [
        isFormOpen,
        editingRecord,
        options.academicSessions,
        form.academicSessionId,
    ]);

    const isSaving = isCreating || isUpdating;
    const detailRecord = detailData?.data ?? viewingRecord;

    const resetFilters = () => {
        setFilters(emptyFilters);
        setSearch("");
    };

    const openCreateDialog = () => {
        const session =
            options.academicSessions.find(
                (item) => item.isCurrent
            ) ?? options.academicSessions[0];
        const today = todayString();

        setEditingRecord(null);
        setForm({
            ...emptyHomeworkForm,
            academicSessionId: session?.id ?? "",
            assignedDate: today,
            dueDate: addDays(today, 7),
        });
        setFormError("");
        setMessage("");
        setErrorMessage("");
        setIsFormOpen(true);
    };

    const openEditDialog = (record: HomeworkRecord) => {
        setEditingRecord(record);
        setForm({
            title: record.title,
            academicSessionId: record.academicSessionId,
            classId: record.classId,
            sectionId: record.sectionId,
            subjectId: record.subjectId,
            assignedBy: record.assignedBy,
            assignedDate: record.assignedDate,
            dueDate: record.dueDate,
            attachmentUrl: record.attachmentUrl ?? "",
            description: record.description ?? "",
            status:
                record.status === "draft" ? "draft" : "published",
        });
        setFormError("");
        setMessage("");
        setErrorMessage("");
        setIsFormOpen(true);
    };

    const handleFormDialogChange = (open: boolean) => {
        setIsFormOpen(open);

        if (!open) {
            setEditingRecord(null);
            setFormError("");
        }
    };

    const handleSessionChange = (value: string) => {
        setForm((current) => {
            const sectionStillValid = options.sections.some(
                (section) =>
                    section.id === current.sectionId &&
                    section.classId === current.classId &&
                    section.academicSessionId === value
            );

            return {
                ...current,
                academicSessionId: value,
                sectionId: sectionStillValid
                    ? current.sectionId
                    : "",
            };
        });
    };

    const handleClassChange = (value: string) => {
        setForm((current) => {
            const sectionStillValid = options.sections.some(
                (section) =>
                    section.id === current.sectionId &&
                    section.classId === value &&
                    section.academicSessionId ===
                        current.academicSessionId
            );

            return {
                ...current,
                classId: value,
                sectionId: sectionStillValid
                    ? current.sectionId
                    : "",
            };
        });
    };

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        setFormError("");
        setMessage("");
        setErrorMessage("");

        if (!form.title.trim()) {
            setFormError("Homework title is required.");
            return;
        }

        if (
            !form.academicSessionId ||
            !form.classId ||
            !form.sectionId ||
            !form.subjectId
        ) {
            setFormError(
                "Academic session, class, section and subject are required."
            );
            return;
        }

        if (!form.assignedBy) {
            setFormError(
                "Select the employee assigning this homework. Your SCHOOL_OWNER account is not automatically linked to an employee."
            );
            return;
        }

        if (!form.assignedDate || !form.dueDate) {
            setFormError("Assigned date and due date are required.");
            return;
        }

        if (form.dueDate < form.assignedDate) {
            setFormError(
                "Due date cannot be before the assigned date."
            );
            return;
        }

        const attachmentUrl = form.attachmentUrl.trim();

        if (attachmentUrl) {
            try {
                const parsed = new URL(attachmentUrl);

                if (
                    parsed.protocol !== "http:" &&
                    parsed.protocol !== "https:"
                ) {
                    throw new Error("Unsupported protocol");
                }
            } catch {
                setFormError(
                    "Attachment URL must be a valid http(s) URL."
                );
                return;
            }
        }

        const payload = {
            title: form.title.trim(),
            academicSessionId: form.academicSessionId,
            classId: form.classId,
            sectionId: form.sectionId,
            subjectId: form.subjectId,
            assignedBy: form.assignedBy,
            assignedDate: form.assignedDate,
            dueDate: form.dueDate,
            attachmentUrl: attachmentUrl || undefined,
            description: form.description.trim() || undefined,
            status: form.status,
        };

        try {
            if (editingRecord) {
                await updateHomework({
                    id: editingRecord.id,
                    body: payload,
                }).unwrap();
                setMessage("Homework updated successfully.");
            } else {
                await createHomework(payload).unwrap();
                setMessage("Homework created successfully.");
            }

            setIsFormOpen(false);
            setEditingRecord(null);
        } catch (submitError: unknown) {
            setFormError(
                getApiErrorMessage(
                    submitError,
                    editingRecord
                        ? "Failed to update homework."
                        : "Failed to create homework."
                )
            );
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) {
            return;
        }

        setMessage("");
        setErrorMessage("");

        try {
            await deleteHomework(deleteTarget.id).unwrap();
            setMessage("Homework deleted successfully.");
            setDeleteTarget(null);

            if (viewingRecord?.id === deleteTarget.id) {
                setViewingRecord(null);
            }
        } catch (deleteError: unknown) {
            setErrorMessage(
                getApiErrorMessage(
                    deleteError,
                    "Failed to delete homework."
                )
            );
            setDeleteTarget(null);
        }
    };

    const emptyMessage =
        searchText ||
        filters.classId !== "all" ||
        filters.sectionId !== "all" ||
        filters.subjectId !== "all" ||
        filters.date
            ? "No homework matches the current search and filters."
            : "No homework yet. Create the first assignment to get started.";

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-800 md:text-3xl">
                            Homework Management
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Create, assign and track homework for
                            classes, sections and subjects.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => refetch()}
                            disabled={isFetching}
                        >
                            <RefreshCw
                                className={`size-4 ${
                                    isFetching ? "animate-spin" : ""
                                }`}
                            />
                            Refresh
                        </Button>
                        <Button type="button" onClick={openCreateDialog}>
                            <Plus className="size-4" />
                            Create Homework
                        </Button>
                    </div>
                </div>

                {message && (
                    <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {message}
                    </div>
                )}

                {errorMessage && (
                    <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {errorMessage}
                    </div>
                )}

                {isError && (
                    <div className="flex flex-col gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
                        <span>
                            {getApiErrorMessage(
                                error,
                                "Failed to load homework."
                            )}
                        </span>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => refetch()}
                        >
                            Try again
                        </Button>
                    </div>
                )}

                {isOptionsError && (
                    <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                        {getApiErrorMessage(
                            optionsError,
                            "Failed to load homework options. Create and edit forms may be incomplete."
                        )}
                    </div>
                )}

                {!isOptionsLoading &&
                    !isOptionsError &&
                    options.employees.length === 0 && (
                        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                            No employees were found for this school.
                            Add an employee or teacher before creating
                            homework. The SCHOOL_OWNER account is not
                            automatically linked to an employee.
                        </div>
                    )}

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <BookOpenCheck className="size-4" />
                                Total Homework
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-slate-900">
                                {totalCount}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <CheckCircle2 className="size-4" />
                                Published
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-emerald-600">
                                {publishedCount}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <FileText className="size-4" />
                                Drafts
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-amber-600">
                                {draftCount}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <Clock className="size-4" />
                                Overdue
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-red-600">
                                {overdueCount}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="rounded-xl border bg-white p-4 md:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">
                                Homework List
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                {filteredRecords.length} homework
                                {filteredRecords.length === 1
                                    ? ""
                                    : "s"}{" "}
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
                                placeholder="Search homework..."
                                className="pl-9"
                            />
                        </div>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                        <div className="space-y-2">
                            <Label>Class</Label>
                            <Select
                                value={filters.classId}
                                onValueChange={(value) =>
                                    setFilters((current) => ({
                                        ...current,
                                        classId: value,
                                        sectionId: "all",
                                    }))
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All classes" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All classes
                                    </SelectItem>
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

                        <div className="space-y-2">
                            <Label>Section</Label>
                            <Select
                                value={filters.sectionId}
                                onValueChange={(value) =>
                                    setFilters((current) => ({
                                        ...current,
                                        sectionId: value,
                                    }))
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All sections" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All sections
                                    </SelectItem>
                                    {filterSections.map((section) => (
                                        <SelectItem
                                            key={section.id}
                                            value={section.id}
                                        >
                                            {selectedFilterClass
                                                ? section.name
                                                : `${
                                                      classNames.get(
                                                          section.classId
                                                      ) ??
                                                      "Class"
                                                  } - ${section.name}`}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Subject</Label>
                            <Select
                                value={filters.subjectId}
                                onValueChange={(value) =>
                                    setFilters((current) => ({
                                        ...current,
                                        subjectId: value,
                                    }))
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All subjects" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All subjects
                                    </SelectItem>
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
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="homeworkDateFilter">
                                Assigned Date
                            </Label>
                            <Input
                                id="homeworkDateFilter"
                                type="date"
                                value={filters.date}
                                onChange={(event) =>
                                    setFilters((current) => ({
                                        ...current,
                                        date: event.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="flex items-end">
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full"
                                onClick={resetFilters}
                            >
                                Reset Filters
                            </Button>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                            <Loader2 className="size-4 animate-spin" />
                            Loading homework...
                        </div>
                    ) : (
                        <div className="mt-4">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Homework</TableHead>
                                        <TableHead>Class</TableHead>
                                        <TableHead>Subject</TableHead>
                                        <TableHead>Assigned By</TableHead>
                                        <TableHead>Assigned</TableHead>
                                        <TableHead>Due</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">
                                            Actions
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredRecords.map((record) => (
                                        <TableRow key={record.id}>
                                            <TableCell>
                                                <div className="flex items-start gap-2">
                                                    <div className="font-medium text-slate-900">
                                                        {record.title}
                                                    </div>
                                                    {record.attachmentUrl && (
                                                        <Paperclip
                                                            className="mt-0.5 size-3.5 shrink-0 text-slate-400"
                                                            aria-label="Has attachment"
                                                        />
                                                    )}
                                                </div>
                                                {record.description && (
                                                    <div className="mt-1 max-w-xs truncate text-xs text-slate-500">
                                                        {record.description}
                                                    </div>
                                                )}
                                                <div className="mt-1 text-xs text-slate-400">
                                                    {
                                                        record.academicSessionName
                                                    }
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div>{record.className}</div>
                                                <div className="text-xs text-slate-500">
                                                    Section{" "}
                                                    {record.sectionName}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {record.subjectName}
                                            </TableCell>
                                            <TableCell>
                                                <div>
                                                    {record.assignedByName}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {
                                                        record.assignedByEmployeeNumber
                                                    }
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {formatDate(
                                                    record.assignedDate
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div>
                                                    {formatDate(
                                                        record.dueDate
                                                    )}
                                                </div>
                                                {isOverdue(record) && (
                                                    <div className="text-xs font-medium text-red-600">
                                                        Overdue
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="secondary"
                                                    className={getStatusClass(
                                                        record.status
                                                    )}
                                                >
                                                    {record.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button
                                                        type="button"
                                                        size="icon-sm"
                                                        variant="outline"
                                                        aria-label={`View ${record.title}`}
                                                        onClick={() =>
                                                            setViewingRecord(
                                                                record
                                                            )
                                                        }
                                                    >
                                                        <Eye className="size-3.5" />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="icon-sm"
                                                        variant="outline"
                                                        aria-label={`Edit ${record.title}`}
                                                        onClick={() =>
                                                            openEditDialog(
                                                                record
                                                            )
                                                        }
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="icon-sm"
                                                        variant="destructive"
                                                        aria-label={`Delete ${record.title}`}
                                                        onClick={() =>
                                                            setDeleteTarget(
                                                                record
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}

                                    {filteredRecords.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={8}
                                                className="py-12 text-center text-slate-500"
                                            >
                                                <p>{emptyMessage}</p>
                                                <div className="mt-3 flex flex-wrap justify-center gap-2">
                                                    {records.length > 0 && (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={
                                                                resetFilters
                                                            }
                                                        >
                                                            Clear Search &
                                                            Filters
                                                        </Button>
                                                    )}
                                                    {records.length ===
                                                        0 && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            onClick={
                                                                openCreateDialog
                                                            }
                                                        >
                                                            <Plus className="size-4" />
                                                            Create Homework
                                                        </Button>
                                                    )}
                                                </div>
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
                open={isFormOpen}
                onOpenChange={handleFormDialogChange}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editingRecord
                                ? "Edit Homework"
                                : "Create Homework"}
                        </DialogTitle>
                        <DialogDescription>
                            {editingRecord
                                ? "Update the homework details below."
                                : "Assign homework to a class section using an existing employee, subject and academic session."}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="homeworkTitle">
                                Title *
                            </Label>
                            <Input
                                id="homeworkTitle"
                                value={form.title}
                                onChange={(event) =>
                                    setForm((current) => ({
                                        ...current,
                                        title: event.target.value,
                                    }))
                                }
                                placeholder="e.g. Chapter 5 practice questions"
                                required
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label>Academic Session *</Label>
                                <Select
                                    value={form.academicSessionId}
                                    onValueChange={handleSessionChange}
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
                                    onValueChange={handleClassChange}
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

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label>Section *</Label>
                                <Select
                                    value={form.sectionId}
                                    onValueChange={(value) =>
                                        setForm((current) => ({
                                            ...current,
                                            sectionId: value,
                                        }))
                                    }
                                    disabled={
                                        !form.classId ||
                                        !form.academicSessionId
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select section" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {formSections.map((section) => (
                                            <SelectItem
                                                key={section.id}
                                                value={section.id}
                                            >
                                                {section.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {form.classId &&
                                    form.academicSessionId &&
                                    formSections.length === 0 && (
                                        <p className="text-xs text-amber-600">
                                            No sections exist for this
                                            class and academic session.
                                        </p>
                                    )}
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
                                            No subjects found. Create a
                                            subject from the Exams page
                                            first.
                                        </p>
                                    )}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Assigned Employee *</Label>
                            <Select
                                value={form.assignedBy}
                                onValueChange={(value) =>
                                    setForm((current) => ({
                                        ...current,
                                        assignedBy: value,
                                    }))
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select the employee assigning this homework" />
                                </SelectTrigger>
                                <SelectContent>
                                    {options.employees.map((employee) => (
                                        <SelectItem
                                            key={employee.id}
                                            value={employee.id}
                                        >
                                            {getEmployeeName(employee)}
                                            {employee.employeeNumber
                                                ? ` (${employee.employeeNumber})`
                                                : ""}
                                            {employee.isActive
                                                ? ""
                                                : " - inactive"}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-slate-500">
                                The signed-in owner is not linked to an
                                employee. Choose an existing employee;
                                the API will reject the request if the
                                employee is invalid for this school.
                            </p>
                            {!isOptionsLoading &&
                                options.employees.length === 0 && (
                                    <p className="text-xs text-amber-600">
                                        No employees found. Add an
                                        employee before assigning
                                        homework.
                                    </p>
                                )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-2">
                                <Label htmlFor="assignedDate">
                                    Assigned Date *
                                </Label>
                                <Input
                                    id="assignedDate"
                                    type="date"
                                    value={form.assignedDate}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            assignedDate:
                                                event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="dueDate">
                                    Due Date *
                                </Label>
                                <Input
                                    id="dueDate"
                                    type="date"
                                    value={form.dueDate}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            dueDate: event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select
                                    value={form.status}
                                    onValueChange={(value) =>
                                        setForm((current) => ({
                                            ...current,
                                            status:
                                                value as HomeworkStatus,
                                        }))
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="published">
                                            Published
                                        </SelectItem>
                                        <SelectItem value="draft">
                                            Draft
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="attachmentUrl">
                                Attachment URL
                            </Label>
                            <Input
                                id="attachmentUrl"
                                type="url"
                                value={form.attachmentUrl}
                                onChange={(event) =>
                                    setForm((current) => ({
                                        ...current,
                                        attachmentUrl:
                                            event.target.value,
                                    }))
                                }
                                placeholder="https://example.com/homework.pdf"
                            />
                            <p className="text-xs text-slate-500">
                                Optional single link to an existing
                                attachment. No upload is performed.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="homeworkDescription">
                                Description
                            </Label>
                            <Textarea
                                id="homeworkDescription"
                                value={form.description}
                                onChange={(event) =>
                                    setForm((current) => ({
                                        ...current,
                                        description:
                                            event.target.value,
                                    }))
                                }
                                placeholder="Optional instructions for students"
                            />
                        </div>

                        {formError && (
                            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                {formError}
                            </p>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                    handleFormDialogChange(false)
                                }
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSaving}>
                                {isSaving && (
                                    <Loader2 className="size-4 animate-spin" />
                                )}
                                {editingRecord
                                    ? "Save Changes"
                                    : "Create Homework"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={!!viewingRecord}
                onOpenChange={(open) => {
                    if (!open) {
                        setViewingRecord(null);
                    }
                }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Homework Details</DialogTitle>
                        <DialogDescription>
                            Full assignment information for this
                            homework.
                        </DialogDescription>
                    </DialogHeader>

                    {isDetailLoading && (
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                            <Loader2 className="size-4 animate-spin" />
                            Loading details...
                        </div>
                    )}

                    {isDetailError && (
                        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                            {getApiErrorMessage(
                                detailError,
                                "Could not refresh this homework. Showing the last loaded details."
                            )}
                        </div>
                    )}

                    {detailRecord && (
                        <div className="space-y-5">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <h3 className="text-lg font-semibold text-slate-900">
                                        {detailRecord.title}
                                    </h3>
                                    <p className="mt-1 text-sm text-slate-500">
                                        {
                                            detailRecord.academicSessionName
                                        }
                                    </p>
                                </div>
                                <Badge
                                    variant="secondary"
                                    className={getStatusClass(
                                        detailRecord.status
                                    )}
                                >
                                    {detailRecord.status}
                                </Badge>
                            </div>

                            {detailRecord.description && (
                                <p className="whitespace-pre-wrap text-sm text-slate-700">
                                    {detailRecord.description}
                                </p>
                            )}

                            <div className="grid gap-4 sm:grid-cols-2">
                                <DetailItem
                                    label="Class"
                                    value={detailRecord.className}
                                />
                                <DetailItem
                                    label="Section"
                                    value={detailRecord.sectionName}
                                />
                                <DetailItem
                                    label="Subject"
                                    value={detailRecord.subjectName}
                                />
                                <DetailItem
                                    label="Assigned By"
                                    value={`${detailRecord.assignedByName} (${detailRecord.assignedByEmployeeNumber})`}
                                />
                                <DetailItem
                                    label="Assigned Date"
                                    value={formatDate(
                                        detailRecord.assignedDate
                                    )}
                                />
                                <DetailItem
                                    label="Due Date"
                                    value={
                                        <span
                                            className={
                                                isOverdue(detailRecord)
                                                    ? "font-medium text-red-600"
                                                    : undefined
                                            }
                                        >
                                            {formatDate(
                                                detailRecord.dueDate
                                            )}
                                            {isOverdue(detailRecord)
                                                ? " (Overdue)"
                                                : ""}
                                        </span>
                                    }
                                />
                            </div>

                            <DetailItem
                                label="Attachment"
                                value={
                                    detailRecord.attachmentUrl ? (
                                        <a
                                            href={
                                                detailRecord.attachmentUrl
                                            }
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-blue-600 underline underline-offset-2"
                                        >
                                            <Paperclip className="size-3.5" />
                                            Open attachment
                                        </a>
                                    ) : (
                                        "No attachment"
                                    )
                                }
                            />

                            <div className="grid gap-2 border-t pt-4 text-xs text-slate-400 sm:grid-cols-2">
                                <span>
                                    Created:{" "}
                                    {new Date(
                                        detailRecord.createdAt
                                    ).toLocaleString("en-IN")}
                                </span>
                                <span>
                                    Updated:{" "}
                                    {new Date(
                                        detailRecord.updatedAt
                                    ).toLocaleString("en-IN")}
                                </span>
                            </div>
                        </div>
                    )}

                    <DialogFooter showCloseButton />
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
                        <DialogTitle>Delete Homework</DialogTitle>
                        <DialogDescription>
                            Delete{" "}
                            <span className="font-medium text-slate-700">
                                {deleteTarget?.title}
                            </span>
                            ? This action cannot be undone.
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
                            Delete Homework
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
