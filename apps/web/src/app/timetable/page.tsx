"use client";

import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    CheckCircle2,
    Clock,
    Eye,
    Loader2,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    Users,
} from "lucide-react";

import {
    useCreateTimetableEntryMutation,
    useDeleteTimetableEntryMutation,
    useGetTimetableEntryByIdQuery,
    useGetTimetableOptionsQuery,
    useGetTimetableQuery,
    useUpdateTimetableEntryMutation,
    type TimetableQueryParams,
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

const weekdays = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
] as const;

type Weekday = (typeof weekdays)[number];

const weekdayLabels: Record<Weekday, string> = {
    monday: "Monday",
    tuesday: "Tuesday",
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday",
};

type TimetableStatus = "active" | "inactive";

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

type TeacherOption = {
    id: string;
    employeeNumber: string;
    firstName: string;
    lastName: string | null;
    designation: string;
    isActive: boolean;
};

type TimetableOptions = {
    academicSessions: AcademicSessionOption[];
    classes: ClassOption[];
    sections: SectionOption[];
    subjects: SubjectOption[];
    teachers: TeacherOption[];
};

type TimetableRecord = {
    id: string;
    academicSessionId: string;
    academicSessionName: string;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    subjectId: string;
    subjectName: string;
    teacherId: string;
    teacherName: string;
    teacherEmployeeNumber: string;
    teacherDesignation: string;
    weekday: string;
    startTime: string;
    endTime: string;
    room: string | null;
    status: string;
    createdAt: string;
    updatedAt: string;
};

type TimetableForm = {
    academicSessionId: string;
    classId: string;
    sectionId: string;
    subjectId: string;
    teacherId: string;
    weekday: Weekday;
    startTime: string;
    endTime: string;
    room: string;
    status: TimetableStatus;
};

type TimetableFilters = {
    academicSessionId: string;
    classId: string;
    sectionId: string;
    teacherId: string;
    subjectId: string;
    weekday: string;
    status: string;
};

const emptyOptions: TimetableOptions = {
    academicSessions: [],
    classes: [],
    sections: [],
    subjects: [],
    teachers: [],
};

const emptyFilters: TimetableFilters = {
    academicSessionId: "",
    classId: "",
    sectionId: "",
    teacherId: "all",
    subjectId: "all",
    weekday: "all",
    status: "all",
};

const emptyForm: TimetableForm = {
    academicSessionId: "",
    classId: "",
    sectionId: "",
    subjectId: "",
    teacherId: "",
    weekday: "monday",
    startTime: "09:00",
    endTime: "10:00",
    room: "",
    status: "active",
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

function getTeacherName(teacher: TeacherOption): string {
    return [teacher.firstName, teacher.lastName]
        .filter(Boolean)
        .join(" ");
}

function toTimeInput(value: string): string {
    return value ? value.slice(0, 5) : "";
}

function normalizeTime(value: string): string {
    return value.length === 5 ? `${value}:00` : value;
}

function formatTime(value: string): string {
    if (!value) {
        return "-";
    }

    const [hourText, minuteText] = value.split(":");
    const hour = Number(hourText);
    const minute = Number(minuteText);

    if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
        return value;
    }

    const suffix = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;

    return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function formatTimeRange(startTime: string, endTime: string): string {
    return `${formatTime(startTime)} – ${formatTime(endTime)}`;
}

function getStatusClass(status: string): string {
    return status === "active"
        ? "bg-emerald-100 text-emerald-700"
        : "bg-slate-200 text-slate-600";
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

export default function TimetablePage() {
    const [filters, setFilters] =
        useState<TimetableFilters>(emptyFilters);
    const [search, setSearch] = useState("");

    const {
        data: optionsData,
        isLoading: isOptionsLoading,
        isError: isOptionsError,
        error: optionsError,
    } = useGetTimetableOptionsQuery();

    const options: TimetableOptions = optionsData?.data ?? emptyOptions;

    const queryParams = useMemo<TimetableQueryParams>(() => {
        const params: TimetableQueryParams = {};

        if (filters.academicSessionId) {
            params.academicSessionId = filters.academicSessionId;
        }

        if (filters.classId) {
            params.classId = filters.classId;
        }

        if (filters.sectionId) {
            params.sectionId = filters.sectionId;
        }

        if (filters.teacherId !== "all") {
            params.teacherId = filters.teacherId;
        }

        if (filters.subjectId !== "all") {
            params.subjectId = filters.subjectId;
        }

        if (filters.weekday !== "all") {
            params.weekday = filters.weekday;
        }

        if (filters.status !== "all") {
            params.status = filters.status;
        }

        return params;
    }, [filters]);

    const boardReady = Boolean(
        filters.academicSessionId &&
        filters.classId &&
        filters.sectionId
    );

    const {
        data: timetableData,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetTimetableQuery(queryParams, {
        skip: !boardReady,
    });

    const [createTimetableEntry, { isLoading: isCreating }] =
        useCreateTimetableEntryMutation();
    const [updateTimetableEntry, { isLoading: isUpdating }] =
        useUpdateTimetableEntryMutation();
    const [deleteTimetableEntry, { isLoading: isDeleting }] =
        useDeleteTimetableEntryMutation();

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRecord, setEditingRecord] =
        useState<TimetableRecord | null>(null);
    const [deleteTarget, setDeleteTarget] =
        useState<TimetableRecord | null>(null);
    const [viewingRecord, setViewingRecord] =
        useState<TimetableRecord | null>(null);
    const [form, setForm] = useState<TimetableForm>(emptyForm);
    const [formError, setFormError] = useState("");
    const [message, setMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const {
        data: detailData,
        isFetching: isDetailLoading,
        isError: isDetailError,
        error: detailError,
    } = useGetTimetableEntryByIdQuery(viewingRecord?.id ?? "", {
        skip: !viewingRecord,
    });

    // Pick a valid default academic session, class and section once
    // options arrive. Invalid selections are replaced when the user
    // changes session or class.
    useEffect(() => {
        if (options.academicSessions.length === 0) {
            return;
        }

        setFilters((current) => {
            const currentSession =
                options.academicSessions.find(
                    (session) => session.isCurrent
                ) ?? options.academicSessions[0];

            const sessionId = options.academicSessions.some(
                (session) => session.id === current.academicSessionId
            )
                ? current.academicSessionId
                : currentSession.id;

            const classId = options.classes.some(
                (classItem) => classItem.id === current.classId
            )
                ? current.classId
                : (options.classes[0]?.id ?? "");

            const sectionStillValid = options.sections.some(
                (section) =>
                    section.id === current.sectionId &&
                    section.classId === classId &&
                    section.academicSessionId === sessionId
            );

            const sectionId = sectionStillValid
                ? current.sectionId
                : (options.sections.find(
                    (section) =>
                        section.classId === classId &&
                        section.academicSessionId === sessionId
                )?.id ?? "");

            if (
                sessionId === current.academicSessionId &&
                classId === current.classId &&
                sectionId === current.sectionId
            ) {
                return current;
            }

            return {
                ...current,
                academicSessionId: sessionId,
                classId,
                sectionId,
            };
        });
    }, [
        options.academicSessions,
        options.classes,
        options.sections,
    ]);

    const records: TimetableRecord[] = Array.isArray(timetableData?.data)
        ? timetableData.data
        : [];

    const classNames = useMemo(
        () =>
            new Map(
                options.classes.map((item) => [item.id, item.name])
            ),
        [options.classes]
    );

    const filterSections = useMemo(
        () =>
            options.sections.filter(
                (section) =>
                    (!filters.academicSessionId ||
                        section.academicSessionId ===
                        filters.academicSessionId) &&
                    (!filters.classId ||
                        section.classId === filters.classId)
            ),
        [options.sections, filters.academicSessionId, filters.classId]
    );

    const formSections = useMemo(
        () =>
            options.sections.filter(
                (section) =>
                    section.classId === form.classId &&
                    section.academicSessionId ===
                    form.academicSessionId
            ),
        [options.sections, form.classId, form.academicSessionId]
    );

    const searchText = search.trim().toLowerCase();

    const filteredRecords = useMemo(
        () =>
            records.filter((record) => {
                if (!searchText) {
                    return true;
                }

                return [
                    record.subjectName,
                    record.teacherName,
                    record.teacherEmployeeNumber,
                    record.room ?? "",
                    record.weekday,
                ].some((value) =>
                    value.toLowerCase().includes(searchText)
                );
            }),
        [records, searchText]
    );

    const entriesByDay = useMemo(() => {
        const groups = new Map<Weekday, TimetableRecord[]>();

        for (const weekday of weekdays) {
            groups.set(weekday, []);
        }

        for (const record of filteredRecords) {
            if ((weekdays as readonly string[]).includes(record.weekday)) {
                groups
                    .get(record.weekday as Weekday)
                    ?.push(record);
            }
        }

        for (const weekday of weekdays) {
            groups
                .get(weekday)
                ?.sort((left, right) =>
                    left.startTime.localeCompare(right.startTime)
                );
        }

        return groups;
    }, [filteredRecords]);

    const activeCount = filteredRecords.filter(
        (record) => record.status === "active"
    ).length;
    const scheduledTeachers = new Set(
        filteredRecords.map((record) => record.teacherId)
    ).size;
    const coveredDays = new Set(
        filteredRecords.map((record) => record.weekday)
    ).size;

    const isSaving = isCreating || isUpdating;
    const detailRecord = detailData?.data ?? viewingRecord;

    const selectedSection = options.sections.find(
        (section) => section.id === filters.sectionId
    );

    const resetFilters = () => {
        const currentSession =
            options.academicSessions.find(
                (session) => session.isCurrent
            ) ?? options.academicSessions[0];
        const classId = options.classes[0]?.id ?? "";
        const sectionId =
            options.sections.find(
                (section) =>
                    section.classId === classId &&
                    section.academicSessionId === currentSession?.id
            )?.id ?? "";

        setFilters({
            ...emptyFilters,
            academicSessionId: currentSession?.id ?? "",
            classId,
            sectionId,
        });
        setSearch("");
    };

    const handleSessionChange = (value: string) => {
        setFilters((current) => {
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
                    : (options.sections.find(
                        (section) =>
                            section.classId === current.classId &&
                            section.academicSessionId === value
                    )?.id ?? ""),
            };
        });
    };

    const handleClassChange = (value: string) => {
        setFilters((current) => {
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
                    : (options.sections.find(
                        (section) =>
                            section.classId === value &&
                            section.academicSessionId ===
                            current.academicSessionId
                    )?.id ?? ""),
            };
        });
    };

    const buildDefaultForm = (): TimetableForm => {
        const sessionId =
            filters.academicSessionId ||
            options.academicSessions.find(
                (session) => session.isCurrent
            )?.id ||
            options.academicSessions[0]?.id ||
            "";
        const classId = filters.classId || options.classes[0]?.id || "";
        const sectionId =
            options.sections.find(
                (section) =>
                    section.classId === classId &&
                    section.academicSessionId === sessionId
            )?.id ?? "";

        return {
            ...emptyForm,
            academicSessionId: sessionId,
            classId,
            sectionId,
        };
    };

    const openCreateDialog = () => {
        setEditingRecord(null);
        setForm(buildDefaultForm());
        setFormError("");
        setMessage("");
        setErrorMessage("");
        setIsFormOpen(true);
    };

    const openEditDialog = (record: TimetableRecord) => {
        setEditingRecord(record);
        setForm({
            academicSessionId: record.academicSessionId,
            classId: record.classId,
            sectionId: record.sectionId,
            subjectId: record.subjectId,
            teacherId: record.teacherId,
            weekday: (weekdays as readonly string[]).includes(
                record.weekday
            )
                ? (record.weekday as Weekday)
                : "monday",
            startTime: toTimeInput(record.startTime),
            endTime: toTimeInput(record.endTime),
            room: record.room ?? "",
            status:
                record.status === "inactive"
                    ? "inactive"
                    : "active",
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

    const handleFormSessionChange = (value: string) => {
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

    const handleFormClassChange = (value: string) => {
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

        if (
            !form.academicSessionId ||
            !form.classId ||
            !form.sectionId ||
            !form.subjectId ||
            !form.teacherId
        ) {
            setFormError(
                "Academic session, class, section, subject and teacher are required."
            );
            return;
        }

        if (!form.startTime || !form.endTime) {
            setFormError("Start time and end time are required.");
            return;
        }

        if (form.startTime >= form.endTime) {
            setFormError("End time must be after start time.");
            return;
        }

        if (form.room.trim().length > 100) {
            setFormError(
                "Room must be 100 characters or fewer."
            );
            return;
        }

        const payload = {
            academicSessionId: form.academicSessionId,
            classId: form.classId,
            sectionId: form.sectionId,
            subjectId: form.subjectId,
            teacherId: form.teacherId,
            weekday: form.weekday,
            startTime: normalizeTime(form.startTime),
            endTime: normalizeTime(form.endTime),
            room: form.room.trim() || undefined,
            status: form.status,
        };

        try {
            const response = editingRecord
                ? await updateTimetableEntry({
                    id: editingRecord.id,
                    body: payload,
                }).unwrap()
                : await createTimetableEntry(payload).unwrap();

            const saved: TimetableRecord | undefined =
                response?.data;

            if (saved) {
                setFilters((current) => ({
                    ...current,
                    academicSessionId: saved.academicSessionId,
                    classId: saved.classId,
                    sectionId: saved.sectionId,
                }));
            }

            setMessage(
                editingRecord
                    ? "Timetable entry updated successfully."
                    : "Timetable entry created successfully."
            );
            setIsFormOpen(false);
            setEditingRecord(null);
        } catch (submitError: unknown) {
            setFormError(
                getApiErrorMessage(
                    submitError,
                    editingRecord
                        ? "Failed to update the timetable entry."
                        : "Failed to create the timetable entry."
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
            await deleteTimetableEntry(deleteTarget.id).unwrap();
            setMessage("Timetable entry deleted successfully.");

            if (viewingRecord?.id === deleteTarget.id) {
                setViewingRecord(null);
            }

            setDeleteTarget(null);
        } catch (deleteError: unknown) {
            setErrorMessage(
                getApiErrorMessage(
                    deleteError,
                    "Failed to delete the timetable entry."
                )
            );
            setDeleteTarget(null);
        }
    };

    const hasActiveFilters =
        Boolean(searchText) ||
        filters.teacherId !== "all" ||
        filters.subjectId !== "all" ||
        filters.weekday !== "all" ||
        filters.status !== "all";

    const emptyMessage = hasActiveFilters
        ? "No periods match the current search and filters."
        : "No periods have been scheduled for this section yet.";

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="mx-auto max-w-[1600px] space-y-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-800 md:text-3xl">
                            Timetable Management
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Plan weekly periods for each class
                            section and keep teachers conflict-free.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => refetch()}
                            disabled={isFetching || !boardReady}
                        >
                            <RefreshCw
                                className={`size-4 ${isFetching ? "animate-spin" : ""
                                    }`}
                            />
                            Refresh
                        </Button>
                        <Button
                            type="button"
                            onClick={openCreateDialog}
                            disabled={isOptionsLoading}
                        >
                            <Plus className="size-4" />
                            Create Period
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
                                "Failed to load the timetable."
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
                            "Failed to load timetable options. Create and edit forms may be incomplete."
                        )}
                    </div>
                )}

                {!isOptionsLoading &&
                    !isOptionsError &&
                    options.academicSessions.length === 0 && (
                        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                            No academic session exists for this school.
                            Create an academic session before planning
                            the timetable.
                        </div>
                    )}

                {!isOptionsLoading &&
                    !isOptionsError &&
                    options.academicSessions.length > 0 &&
                    options.classes.length === 0 && (
                        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                            No classes exist for this school. Create a
                            class and its sections before planning the
                            timetable.
                        </div>
                    )}

                {!isOptionsLoading &&
                    !isOptionsError &&
                    options.teachers.length === 0 && (
                        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                            No employees were found for this school.
                            Add a teacher or employee before creating
                            timetable periods. The SCHOOL_OWNER account
                            is not automatically linked to an employee.
                        </div>
                    )}

                {!isOptionsLoading &&
                    !isOptionsError &&
                    options.subjects.length === 0 && (
                        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                            No subjects exist for this school. Create a
                            subject before planning the timetable.
                        </div>
                    )}

                {boardReady && filterSections.length === 0 && (
                    <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                        The selected class and academic session have
                        no sections. Create a section before planning
                        the timetable.
                    </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <CalendarDays className="size-4" />
                                Periods in View
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-slate-900">
                                {filteredRecords.length}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <CheckCircle2 className="size-4" />
                                Active Periods
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-emerald-600">
                                {activeCount}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <Users className="size-4" />
                                Teachers Scheduled
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-blue-600">
                                {scheduledTeachers}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                <Clock className="size-4" />
                                Days Covered
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-semibold text-indigo-600">
                                {coveredDays}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="rounded-xl border bg-white p-4 md:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">
                                Weekly Timetable
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                {selectedSection
                                    ? `${classNames.get(
                                        selectedSection.classId
                                    ) ?? "Class"
                                    } – Section ${selectedSection.name}`
                                    : "Select a class and section to view the timetable"}
                            </p>
                        </div>

                        <div className="relative w-full sm:max-w-xs">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search subject, teacher or room..."
                                className="pl-9"
                                disabled={!boardReady}
                            />
                        </div>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                        <div className="space-y-2">
                            <Label>Academic Session *</Label>
                            <Select
                                value={filters.academicSessionId}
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
                                value={filters.classId}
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

                        <div className="space-y-2">
                            <Label>Section *</Label>
                            <Select
                                value={filters.sectionId}
                                onValueChange={(value) =>
                                    setFilters((current) => ({
                                        ...current,
                                        sectionId: value,
                                    }))
                                }
                                disabled={
                                    !filters.academicSessionId ||
                                    !filters.classId
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select section" />
                                </SelectTrigger>
                                <SelectContent>
                                    {filterSections.map((section) => (
                                        <SelectItem
                                            key={section.id}
                                            value={section.id}
                                        >
                                            {section.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Teacher</Label>
                            <Select
                                value={filters.teacherId}
                                onValueChange={(value) =>
                                    setFilters((current) => ({
                                        ...current,
                                        teacherId: value,
                                    }))
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All teachers" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All teachers
                                    </SelectItem>
                                    {options.teachers.map((teacher) => (
                                        <SelectItem
                                            key={teacher.id}
                                            value={teacher.id}
                                        >
                                            {getTeacherName(teacher)}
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
                            <Label>Weekday</Label>
                            <Select
                                value={filters.weekday}
                                onValueChange={(value) =>
                                    setFilters((current) => ({
                                        ...current,
                                        weekday: value,
                                    }))
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All weekdays" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All weekdays
                                    </SelectItem>
                                    {weekdays.map((weekday) => (
                                        <SelectItem
                                            key={weekday}
                                            value={weekday}
                                        >
                                            {weekdayLabels[weekday]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Status</Label>
                            <Select
                                value={filters.status}
                                onValueChange={(value) =>
                                    setFilters((current) => ({
                                        ...current,
                                        status: value,
                                    }))
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All statuses" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All statuses
                                    </SelectItem>
                                    <SelectItem value="active">
                                        Active
                                    </SelectItem>
                                    <SelectItem value="inactive">
                                        Inactive
                                    </SelectItem>
                                </SelectContent>
                            </Select>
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

                    {!boardReady ? (
                        <div className="mt-6 rounded-lg border border-dashed p-10 text-center text-sm text-slate-500">
                            Select an academic session, class and
                            section to load the weekly timetable.
                        </div>
                    ) : isLoading ? (
                        <div className="mt-6 flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
                            <Loader2 className="size-4 animate-spin" />
                            Loading timetable...
                        </div>
                    ) : (
                        <div className="mt-6 overflow-x-auto pb-2">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:min-w-[1400px] xl:grid-cols-7">
                                {weekdays.map((weekday) => {
                                    const dayEntries =
                                        entriesByDay.get(weekday) ?? [];

                                    return (
                                        <div
                                            key={weekday}
                                            className="flex flex-col rounded-xl border bg-slate-50/60"
                                        >
                                            <div className="flex items-center justify-between border-b bg-white px-3 py-2.5">
                                                <h3 className="text-sm font-semibold text-slate-800">
                                                    {
                                                        weekdayLabels[
                                                        weekday
                                                        ]
                                                    }
                                                </h3>
                                                <Badge
                                                    variant="secondary"
                                                    className="bg-slate-100 text-slate-600"
                                                >
                                                    {dayEntries.length}
                                                </Badge>
                                            </div>

                                            <div className="flex flex-1 flex-col gap-2 p-2">
                                                {dayEntries.map(
                                                    (record) => (
                                                        <div
                                                            key={
                                                                record.id
                                                            }
                                                            className={`rounded-lg border bg-white p-3 shadow-sm ${record.status ===
                                                                    "inactive"
                                                                    ? "opacity-60"
                                                                    : ""
                                                                }`}
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                                                                    <Clock className="size-3" />
                                                                    {formatTimeRange(
                                                                        record.startTime,
                                                                        record.endTime
                                                                    )}
                                                                </span>
                                                                <Badge
                                                                    variant="secondary"
                                                                    className={getStatusClass(
                                                                        record.status
                                                                    )}
                                                                >
                                                                    {
                                                                        record.status
                                                                    }
                                                                </Badge>
                                                            </div>

                                                            <p className="mt-2 text-sm font-semibold text-slate-900">
                                                                {
                                                                    record.subjectName
                                                                }
                                                            </p>

                                                            <p className="mt-1 truncate text-xs text-slate-600">
                                                                {
                                                                    record.teacherName
                                                                }
                                                            </p>

                                                            <p className="mt-0.5 text-xs text-slate-400">
                                                                {record.room
                                                                    ? `Room ${record.room}`
                                                                    : "No room"}
                                                            </p>

                                                            <div className="mt-2 flex items-center justify-end gap-1.5">
                                                                <Button
                                                                    type="button"
                                                                    size="icon-sm"
                                                                    variant="outline"
                                                                    aria-label={`View ${record.subjectName} on ${weekdayLabels[weekday]}`}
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
                                                                    aria-label={`Edit ${record.subjectName} on ${weekdayLabels[weekday]}`}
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
                                                                    aria-label={`Delete ${record.subjectName} on ${weekdayLabels[weekday]}`}
                                                                    onClick={() =>
                                                                        setDeleteTarget(
                                                                            record
                                                                        )
                                                                    }
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    )
                                                )}

                                                {dayEntries.length === 0 && (
                                                    <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                                                        No periods
                                                        scheduled.
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {filteredRecords.length === 0 && (
                                <div className="mt-4 rounded-lg border border-dashed p-8 text-center text-sm text-slate-500">
                                    <p>{emptyMessage}</p>
                                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                                        {hasActiveFilters && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={resetFilters}
                                            >
                                                Clear Search &
                                                Filters
                                            </Button>
                                        )}
                                        {!hasActiveFilters && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={openCreateDialog}
                                            >
                                                <Plus className="size-4" />
                                                Create Period
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            )}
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
                                ? "Edit Timetable Period"
                                : "Create Timetable Period"}
                        </DialogTitle>
                        <DialogDescription>
                            {editingRecord
                                ? "Update the period details below. Overlapping section or teacher slots are rejected."
                                : "Schedule a period using an existing academic session, class, section, subject and employee."}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label>Academic Session *</Label>
                                <Select
                                    value={form.academicSessionId}
                                    onValueChange={
                                        handleFormSessionChange
                                    }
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
                                    onValueChange={handleFormClassChange}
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
                                            class and academic
                                            session.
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
                                        {options.subjects.map(
                                            (subject) => (
                                                <SelectItem
                                                    key={subject.id}
                                                    value={subject.id}
                                                >
                                                    {subject.name}
                                                    {subject.code
                                                        ? ` (${subject.code})`
                                                        : ""}
                                                </SelectItem>
                                            )
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label>Teacher / Employee *</Label>
                                <Select
                                    value={form.teacherId}
                                    onValueChange={(value) =>
                                        setForm((current) => ({
                                            ...current,
                                            teacherId: value,
                                        }))
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select teacher" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.teachers.map(
                                            (teacher) => (
                                                <SelectItem
                                                    key={teacher.id}
                                                    value={teacher.id}
                                                >
                                                    {getTeacherName(
                                                        teacher
                                                    )}{" "}
                                                    –{" "}
                                                    {
                                                        teacher.designation
                                                    }
                                                    {teacher.isActive
                                                        ? ""
                                                        : " (Inactive)"}
                                                </SelectItem>
                                            )
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Weekday *</Label>
                                <Select
                                    value={form.weekday}
                                    onValueChange={(value) =>
                                        setForm((current) => ({
                                            ...current,
                                            weekday:
                                                value as Weekday,
                                        }))
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select weekday" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {weekdays.map((weekday) => (
                                            <SelectItem
                                                key={weekday}
                                                value={weekday}
                                            >
                                                {
                                                    weekdayLabels[
                                                    weekday
                                                    ]
                                                }
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-2">
                                <Label htmlFor="timetableStartTime">
                                    Start Time *
                                </Label>
                                <Input
                                    id="timetableStartTime"
                                    type="time"
                                    value={form.startTime}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            startTime:
                                                event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="timetableEndTime">
                                    End Time *
                                </Label>
                                <Input
                                    id="timetableEndTime"
                                    type="time"
                                    value={form.endTime}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            endTime:
                                                event.target.value,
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
                                                value as TimetableStatus,
                                        }))
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">
                                            Active
                                        </SelectItem>
                                        <SelectItem value="inactive">
                                            Inactive
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="timetableRoom">
                                Room
                            </Label>
                            <Input
                                id="timetableRoom"
                                value={form.room}
                                onChange={(event) =>
                                    setForm((current) => ({
                                        ...current,
                                        room: event.target.value,
                                    }))
                                }
                                placeholder="e.g. Room 12 / Lab 2"
                                maxLength={100}
                            />
                        </div>

                        {formError && (
                            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                                {formError}
                            </div>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                    handleFormDialogChange(false)
                                }
                                disabled={isSaving}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSaving}>
                                {isSaving && (
                                    <Loader2 className="size-4 animate-spin" />
                                )}
                                {editingRecord
                                    ? "Save Changes"
                                    : "Create Period"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={Boolean(viewingRecord)}
                onOpenChange={(open) => {
                    if (!open) {
                        setViewingRecord(null);
                    }
                }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Timetable Period</DialogTitle>
                        <DialogDescription>
                            Full details for the selected period.
                        </DialogDescription>
                    </DialogHeader>

                    {isDetailLoading ? (
                        <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                            <Loader2 className="size-4 animate-spin" />
                            Loading details...
                        </div>
                    ) : isDetailError ? (
                        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            {getApiErrorMessage(
                                detailError,
                                "Failed to load the timetable entry."
                            )}
                        </div>
                    ) : detailRecord ? (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <DetailItem
                                label="Academic Session"
                                value={
                                    detailRecord.academicSessionName
                                }
                            />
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
                                label="Teacher"
                                value={
                                    <span>
                                        {detailRecord.teacherName}
                                        <span className="block text-xs text-slate-500">
                                            {
                                                detailRecord.teacherEmployeeNumber
                                            }{" "}
                                            ·{" "}
                                            {
                                                detailRecord.teacherDesignation
                                            }
                                        </span>
                                    </span>
                                }
                            />
                            <DetailItem
                                label="Weekday"
                                value={
                                    weekdayLabels[
                                    detailRecord.weekday as Weekday
                                    ] ?? detailRecord.weekday
                                }
                            />
                            <DetailItem
                                label="Time"
                                value={formatTimeRange(
                                    detailRecord.startTime,
                                    detailRecord.endTime
                                )}
                            />
                            <DetailItem
                                label="Room"
                                value={
                                    detailRecord.room || "No room"
                                }
                            />
                            <DetailItem
                                label="Status"
                                value={
                                    <Badge
                                        variant="secondary"
                                        className={getStatusClass(
                                            detailRecord.status
                                        )}
                                    >
                                        {detailRecord.status}
                                    </Badge>
                                }
                            />
                            <DetailItem
                                label="Created"
                                value={new Date(
                                    detailRecord.createdAt
                                ).toLocaleString("en-IN")}
                            />
                            <DetailItem
                                label="Updated"
                                value={new Date(
                                    detailRecord.updatedAt
                                ).toLocaleString("en-IN")}
                            />
                        </div>
                    ) : (
                        <p className="text-sm text-slate-500">
                            Timetable entry not found.
                        </p>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setViewingRecord(null)}
                        >
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={Boolean(deleteTarget)}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeleteTarget(null);
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            Delete Timetable Period
                        </DialogTitle>
                        <DialogDescription>
                            This permanently removes the selected
                            period from the timetable.
                        </DialogDescription>
                    </DialogHeader>

                    {deleteTarget && (
                        <div className="rounded-lg border bg-slate-50 p-4 text-sm text-slate-700">
                            <p className="font-medium text-slate-900">
                                {deleteTarget.subjectName}
                            </p>
                            <p className="mt-1">
                                {weekdayLabels[
                                    deleteTarget.weekday as Weekday
                                ] ?? deleteTarget.weekday}{" "}
                                ·{" "}
                                {formatTimeRange(
                                    deleteTarget.startTime,
                                    deleteTarget.endTime
                                )}
                            </p>
                            <p className="mt-1 text-slate-500">
                                {deleteTarget.className} – Section{" "}
                                {deleteTarget.sectionName} ·{" "}
                                {deleteTarget.teacherName}
                            </p>
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteTarget(null)}
                            disabled={isDeleting}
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
                            Delete Period
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
