"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    ArrowLeft,
    Award,
    CheckCircle2,
    ClipboardCheck,
    ClipboardList,
    Loader2,
    Percent,
    Save,
    TrendingDown,
    TrendingUp,
    Users,
    XCircle,
} from "lucide-react";

import {
    useGetExamResultsQuery,
    useGetExamsQuery,
    useSaveExamMarksMutation,
} from "@/lib/api";
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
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
};

type StudentResult = {
    enrollmentId: string;
    studentId: string;
    admissionNumber: string;
    firstName: string;
    lastName: string;
    rollNumber: string | null;
    sectionName: string;
    markId: string | null;
    obtainedMarks: number | null;
    remarks: string | null;
    percentage: number | null;
    grade: string | null;
    result: "PASS" | "FAIL" | "PENDING";
    isPassed: boolean | null;
};

type ResultSummary = {
    totalStudents: number;
    enteredCount: number;
    pendingCount: number;
    passedCount: number;
    failedCount: number;
    averagePercentage: number;
    highestPercentage: number;
    lowestPercentage: number;
    passPercentage: number;
};

type MarksEntry = {
    obtainedMarks: string;
    remarks: string;
};

const emptySummary: ResultSummary = {
    totalStudents: 0,
    enteredCount: 0,
    pendingCount: 0,
    passedCount: 0,
    failedCount: 0,
    averagePercentage: 0,
    highestPercentage: 0,
    lowestPercentage: 0,
    passPercentage: 0,
};

const numberFormatter = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
});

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

function formatNumber(value: number | null | undefined): string {
    if (value === null || value === undefined || !Number.isFinite(value)) {
        return "-";
    }

    return numberFormatter.format(value);
}

function formatPercentage(value: number | null | undefined): string {
    if (value === null || value === undefined || !Number.isFinite(value)) {
        return "-";
    }

    return `${numberFormatter.format(value)}%`;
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

function getResultBadge(
    result: StudentResult["result"],
    isPassed: boolean | null
) {
    if (result === "PENDING") {
        return (
            <Badge variant="secondary" className="bg-slate-100 text-slate-600">
                Pending
            </Badge>
        );
    }

    return isPassed ? (
        <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
            Pass
        </Badge>
    ) : (
        <Badge variant="destructive">Fail</Badge>
    );
}

export default function MarksPage() {
    const {
        data: examsData,
        isLoading: isExamsLoading,
        isError: isExamsError,
        error: examsError,
        refetch: refetchExams,
    } = useGetExamsQuery();

    const [selectedExamId, setSelectedExamId] = useState("");
    const [hasResolvedInitialExam, setHasResolvedInitialExam] =
        useState(false);
    const [entries, setEntries] = useState<Record<string, MarksEntry>>({});
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const {
        data: resultsData,
        isLoading: isResultsLoading,
        isFetching: isResultsFetching,
        isError: isResultsError,
        error: resultsError,
        refetch: refetchResults,
    } = useGetExamResultsQuery(selectedExamId, {
        skip: !selectedExamId,
    });

    const [saveExamMarks, { isLoading: isSaving }] =
        useSaveExamMarksMutation();

    const exams: ExamRecord[] = Array.isArray(examsData?.data)
        ? examsData.data
        : [];

    const results = resultsData?.data;
    const resultsBelongToSelectedExam =
        !!selectedExamId && results?.exam?.id === selectedExamId;

    const resultStudents: StudentResult[] =
        resultsBelongToSelectedExam && Array.isArray(results?.students)
            ? (results.students as StudentResult[])
            : [];

    const summary: ResultSummary =
        resultsBelongToSelectedExam && results?.summary
            ? results.summary
            : emptySummary;

    const selectedExam: ExamRecord | null =
        (resultsBelongToSelectedExam ? results?.exam : null) ??
        exams.find((exam) => exam.id === selectedExamId) ??
        null;

    const maxMarks = Number(selectedExam?.maxMarks ?? 0);

    useEffect(() => {
        if (isExamsLoading || isExamsError || hasResolvedInitialExam) {
            return;
        }

        const queryExamId =
            typeof window !== "undefined"
                ? new URLSearchParams(window.location.search).get(
                      "examId"
                  )
                : null;

        const matchingExam = queryExamId
            ? exams.find((exam) => exam.id === queryExamId)
            : null;

        setSelectedExamId(matchingExam?.id ?? exams[0]?.id ?? "");
        setHasResolvedInitialExam(true);
    }, [exams, hasResolvedInitialExam, isExamsError, isExamsLoading]);

    useEffect(() => {
        if (
            !hasResolvedInitialExam ||
            isExamsLoading ||
            isExamsError ||
            exams.length === 0
        ) {
            return;
        }

        if (
            selectedExamId &&
            exams.some((exam) => exam.id === selectedExamId)
        ) {
            return;
        }

        setSelectedExamId(exams[0].id);
    }, [
        exams,
        hasResolvedInitialExam,
        isExamsError,
        isExamsLoading,
        selectedExamId,
    ]);

    useEffect(() => {
        if (!hasResolvedInitialExam || typeof window === "undefined") {
            return;
        }

        const url = new URL(window.location.href);

        if (selectedExamId) {
            url.searchParams.set("examId", selectedExamId);
        } else {
            url.searchParams.delete("examId");
        }

        window.history.replaceState(null, "", url.toString());
    }, [hasResolvedInitialExam, selectedExamId]);

    useEffect(() => {
        setEntries({});
        setMessage("");
        setError("");
    }, [selectedExamId]);

    useEffect(() => {
        if (
            !selectedExamId ||
            results?.exam?.id !== selectedExamId ||
            !Array.isArray(results?.students)
        ) {
            return;
        }

        const nextEntries: Record<string, MarksEntry> = {};

        for (const student of results.students as StudentResult[]) {
            nextEntries[student.studentId] = {
                obtainedMarks:
                    student.obtainedMarks === null ||
                    student.obtainedMarks === undefined
                        ? ""
                        : String(student.obtainedMarks),
                remarks: student.remarks ?? "",
            };
        }

        setEntries(nextEntries);
    }, [results, selectedExamId]);

    const getEntry = (studentId: string): MarksEntry =>
        entries[studentId] ?? {
            obtainedMarks: "",
            remarks: "",
        };

    const isStudentDirty = (student: StudentResult): boolean => {
        const entry = entries[student.studentId];

        if (!entry) {
            return false;
        }

        const rawMarks = entry.obtainedMarks.trim();
        const originalMarks = student.obtainedMarks;
        const marksChanged =
            rawMarks === ""
                ? originalMarks !== null
                : originalMarks === null ||
                  Number(rawMarks) !== originalMarks;

        const remarksChanged =
            entry.remarks.trim() !== (student.remarks ?? "").trim();

        return marksChanged || remarksChanged;
    };

    const unsavedCount = resultStudents.filter(isStudentDirty).length;

    const updateEntry = (
        studentId: string,
        field: keyof MarksEntry,
        value: string
    ) => {
        setEntries((current) => {
            const existing = current[studentId] ?? {
                obtainedMarks: "",
                remarks: "",
            };

            return {
                ...current,
                [studentId]: {
                    ...existing,
                    [field]: value,
                },
            };
        });
        setMessage("");
        setError("");
    };

    const handleSave = async () => {
        if (!selectedExamId || isSaving) {
            return;
        }

        setMessage("");
        setError("");

        if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
            setError("This exam does not have a valid maximum mark.");
            return;
        }

        const payload: Array<{
            studentId: string;
            obtainedMarks: number;
            remarks: string | null;
        }> = [];

        for (const student of resultStudents) {
            const entry = getEntry(student.studentId);
            const rawMarks = entry.obtainedMarks.trim();
            const remarks = entry.remarks.trim();
            const studentName =
                `${student.firstName} ${student.lastName}`.trim();

            if (!rawMarks) {
                if (student.obtainedMarks !== null) {
                    setError(
                        `Marks already entered for ${studentName} cannot be cleared.`
                    );
                    return;
                }

                if (remarks) {
                    setError(
                        `Enter marks for ${studentName} before adding remarks.`
                    );
                    return;
                }

                continue;
            }

            const obtainedMarks = Number(rawMarks);

            if (
                !Number.isFinite(obtainedMarks) ||
                obtainedMarks < 0
            ) {
                setError(
                    `Marks for ${studentName} must be a valid number of zero or more.`
                );
                return;
            }

            if (obtainedMarks > maxMarks) {
                setError(
                    `Marks for ${studentName} cannot exceed the maximum of ${formatNumber(
                        maxMarks
                    )}.`
                );
                return;
            }

            if (remarks.length > 1000) {
                setError(
                    `Remarks for ${studentName} must be 1000 characters or fewer.`
                );
                return;
            }

            const marksChanged =
                student.obtainedMarks === null ||
                obtainedMarks !== student.obtainedMarks;
            const remarksChanged =
                remarks !== (student.remarks ?? "").trim();

            if (marksChanged || remarksChanged) {
                payload.push({
                    studentId: student.studentId,
                    obtainedMarks,
                    remarks: remarks || null,
                });
            }
        }

        if (payload.length === 0) {
            setError("No changes to save.");
            return;
        }

        try {
            await saveExamMarks({
                examId: selectedExamId,
                marks: payload,
            }).unwrap();

            setMessage(
                `Marks saved for ${payload.length} student${
                    payload.length === 1 ? "" : "s"
                }.`
            );
        } catch (saveError: unknown) {
            setError(
                getApiErrorMessage(saveError, "Failed to save marks.")
            );
        }
    };

    const handleRefreshResults = () => {
        void refetchResults();
    };

    return (
        <div className="bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                        <Link
                            href="/exams"
                            className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"
                        >
                            <ArrowLeft className="size-4" />
                            Back to Exams
                        </Link>
                        <h1 className="mt-2 text-3xl font-bold text-slate-800">
                            Marks &amp; Results
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Enter student marks, track progress, and
                            review exam results.
                        </p>
                    </div>

                    <Button asChild variant="outline">
                        <Link href="/exams">
                            <ClipboardList className="size-4" />
                            Manage Exams
                        </Link>
                    </Button>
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

                {isExamsLoading && (
                    <Card>
                        <CardContent className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
                            <Loader2 className="size-5 animate-spin" />
                            Loading exams...
                        </CardContent>
                    </Card>
                )}

                {isExamsError && (
                    <Card>
                        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                            <XCircle className="size-8 text-red-500" />
                            <div>
                                <p className="font-medium text-slate-900">
                                    Exams could not be loaded
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                    {getApiErrorMessage(
                                        examsError,
                                        "Please check your connection and try again."
                                    )}
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => void refetchExams()}
                            >
                                Try Again
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {!isExamsLoading &&
                    !isExamsError &&
                    exams.length === 0 && (
                        <Card>
                            <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
                                <ClipboardCheck className="size-10 text-slate-400" />
                                <div>
                                    <p className="font-medium text-slate-900">
                                        No exams available
                                    </p>
                                    <p className="mt-1 max-w-md text-sm text-slate-500">
                                        Create an exam first, then come
                                        back here to enter marks and
                                        review results.
                                    </p>
                                </div>
                                <Button asChild>
                                    <Link href="/exams">
                                        <ClipboardList className="size-4" />
                                        Create an Exam
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    )}

                {!isExamsLoading &&
                    !isExamsError &&
                    exams.length > 0 && (
                        <>
                            <Card>
                                <CardHeader>
                                    <CardTitle>Select Exam</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="max-w-2xl space-y-2">
                                        <Label>Exam</Label>
                                        <Select
                                            value={selectedExamId}
                                            onValueChange={
                                                setSelectedExamId
                                            }
                                        >
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Choose an exam" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {exams.map((exam) => (
                                                    <SelectItem
                                                        key={exam.id}
                                                        value={exam.id}
                                                    >
                                                        {exam.name} -{" "}
                                                        {exam.className} -{" "}
                                                        {exam.subjectName}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {selectedExam && (
                                        <div className="grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-6">
                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Session
                                                </p>
                                                <p className="mt-1 text-sm font-medium text-slate-900">
                                                    {
                                                        selectedExam.academicSessionName
                                                    }
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Class
                                                </p>
                                                <p className="mt-1 text-sm font-medium text-slate-900">
                                                    {selectedExam.className}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Subject
                                                </p>
                                                <p className="mt-1 text-sm font-medium text-slate-900">
                                                    {
                                                        selectedExam.subjectName
                                                    }
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Exam Date
                                                </p>
                                                <p className="mt-1 text-sm font-medium text-slate-900">
                                                    {formatDate(
                                                        selectedExam.examDate
                                                    )}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Max / Pass
                                                </p>
                                                <p className="mt-1 text-sm font-medium text-slate-900">
                                                    {formatNumber(
                                                        selectedExam.maxMarks
                                                    )}{" "}
                                                    /{" "}
                                                    {formatNumber(
                                                        selectedExam.passingMarks
                                                    )}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-slate-500">
                                                    Status
                                                </p>
                                                <Badge
                                                    variant="secondary"
                                                    className={cn(
                                                        "mt-1 capitalize",
                                                        getStatusClass(
                                                            selectedExam.status
                                                        )
                                                    )}
                                                >
                                                    {selectedExam.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {!selectedExamId && (
                                <Card>
                                    <CardContent className="py-12 text-center text-sm text-slate-500">
                                        Select an exam to enter marks.
                                    </CardContent>
                                </Card>
                            )}

                            {selectedExamId &&
                                isResultsLoading &&
                                !resultsBelongToSelectedExam && (
                                    <Card>
                                        <CardContent className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
                                            <Loader2 className="size-5 animate-spin" />
                                            Loading exam results...
                                        </CardContent>
                                    </Card>
                                )}

                            {selectedExamId &&
                                isResultsError &&
                                !resultsBelongToSelectedExam && (
                                    <Card>
                                        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                                            <XCircle className="size-8 text-red-500" />
                                            <div>
                                                <p className="font-medium text-slate-900">
                                                    Exam results could
                                                    not be loaded
                                                </p>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    {getApiErrorMessage(
                                                        resultsError,
                                                        "Please try again."
                                                    )}
                                                </p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={
                                                    handleRefreshResults
                                                }
                                            >
                                                Try Again
                                            </Button>
                                        </CardContent>
                                    </Card>
                                )}

                            {resultsBelongToSelectedExam && (
                                <>
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <h2 className="text-lg font-semibold text-slate-900">
                                                Result Summary
                                            </h2>
                                            <p className="mt-1 text-sm text-slate-500">
                                                Based on saved marks
                                                for this exam.
                                            </p>
                                        </div>

                                        {isResultsFetching &&
                                            !isResultsLoading && (
                                                <span className="flex items-center gap-1 text-xs text-slate-500">
                                                    <Loader2 className="size-3 animate-spin" />
                                                    Refreshing
                                                </span>
                                            )}
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                                    <Users className="size-4" />
                                                    Total Students
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                <p className="text-3xl font-semibold text-slate-900">
                                                    {
                                                        summary.totalStudents
                                                    }
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    Active in this class
                                                </p>
                                            </CardContent>
                                        </Card>

                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                                    <ClipboardCheck className="size-4" />
                                                    Marks Entered
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                <p className="text-3xl font-semibold text-slate-900">
                                                    {
                                                        summary.enteredCount
                                                    }
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    {
                                                        summary.pendingCount
                                                    }{" "}
                                                    pending
                                                </p>
                                            </CardContent>
                                        </Card>

                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                                    <CheckCircle2 className="size-4" />
                                                    Passed
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                <p className="text-3xl font-semibold text-emerald-600">
                                                    {
                                                        summary.passedCount
                                                    }
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    {formatPercentage(
                                                        summary.passPercentage
                                                    )}{" "}
                                                    pass rate
                                                </p>
                                            </CardContent>
                                        </Card>

                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="flex items-center gap-2 text-sm text-slate-500">
                                                    <XCircle className="size-4" />
                                                    Failed
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                <p className="text-3xl font-semibold text-red-600">
                                                    {
                                                        summary.failedCount
                                                    }
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    Below passing marks
                                                </p>
                                            </CardContent>
                                        </Card>
                                    </div>

                                    <Card>
                                        <CardContent className="grid gap-4 py-4 sm:grid-cols-2 lg:grid-cols-4">
                                            <div className="flex items-center gap-3">
                                                <div className="rounded-full bg-blue-50 p-2 text-blue-600">
                                                    <Percent className="size-4" />
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500">
                                                        Average
                                                    </p>
                                                    <p className="font-semibold text-slate-900">
                                                        {formatPercentage(
                                                            summary.averagePercentage
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="rounded-full bg-emerald-50 p-2 text-emerald-600">
                                                    <TrendingUp className="size-4" />
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500">
                                                        Highest
                                                    </p>
                                                    <p className="font-semibold text-slate-900">
                                                        {formatPercentage(
                                                            summary.highestPercentage
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="rounded-full bg-amber-50 p-2 text-amber-600">
                                                    <TrendingDown className="size-4" />
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500">
                                                        Lowest
                                                    </p>
                                                    <p className="font-semibold text-slate-900">
                                                        {formatPercentage(
                                                            summary.lowestPercentage
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="rounded-full bg-violet-50 p-2 text-violet-600">
                                                    <Award className="size-4" />
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500">
                                                        Pass Rate
                                                    </p>
                                                    <p className="font-semibold text-slate-900">
                                                        {formatPercentage(
                                                            summary.passPercentage
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    <div className="rounded-xl border bg-white">
                                        <div className="flex flex-col gap-3 border-b p-6 sm:flex-row sm:items-center sm:justify-between">
                                            <div>
                                                <h2 className="text-lg font-semibold text-slate-900">
                                                    Student Marks
                                                </h2>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    Enter marks out of{" "}
                                                    {formatNumber(
                                                        maxMarks
                                                    )}{" "}
                                                    and add optional
                                                    remarks.
                                                </p>
                                            </div>

                                            <Button
                                                type="button"
                                                onClick={() =>
                                                    void handleSave()
                                                }
                                                disabled={
                                                    isSaving ||
                                                    unsavedCount === 0 ||
                                                    resultStudents.length ===
                                                        0
                                                }
                                            >
                                                {isSaving ? (
                                                    <Loader2 className="size-4 animate-spin" />
                                                ) : (
                                                    <Save className="size-4" />
                                                )}
                                                Save Marks
                                                {unsavedCount > 0
                                                    ? ` (${unsavedCount})`
                                                    : ""}
                                            </Button>
                                        </div>

                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead className="min-w-56">
                                                        Student
                                                    </TableHead>
                                                    <TableHead className="min-w-36">
                                                        Marks
                                                    </TableHead>
                                                    <TableHead>
                                                        Percentage
                                                    </TableHead>
                                                    <TableHead>
                                                        Grade
                                                    </TableHead>
                                                    <TableHead>
                                                        Result
                                                    </TableHead>
                                                    <TableHead className="min-w-64">
                                                        Remarks
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {resultStudents.map(
                                                    (student) => {
                                                        const entry =
                                                            getEntry(
                                                                student.studentId
                                                            );
                                                        const dirty =
                                                            isStudentDirty(
                                                                student
                                                            );

                                                        return (
                                                            <TableRow
                                                                key={
                                                                    student.studentId
                                                                }
                                                                className={
                                                                    dirty
                                                                        ? "bg-amber-50/40"
                                                                        : undefined
                                                                }
                                                            >
                                                                <TableCell>
                                                                    <div className="font-medium text-slate-900">
                                                                        {
                                                                            student.firstName
                                                                        }{" "}
                                                                        {
                                                                            student.lastName
                                                                        }
                                                                    </div>
                                                                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                                                                        <span>
                                                                            Adm:{" "}
                                                                            {
                                                                                student.admissionNumber
                                                                            }
                                                                        </span>
                                                                        <span>
                                                                            Class:{" "}
                                                                            {
                                                                                student.sectionName
                                                                            }
                                                                        </span>
                                                                        {student.rollNumber && (
                                                                            <span>
                                                                                Roll:{" "}
                                                                                {
                                                                                    student.rollNumber
                                                                                }
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </TableCell>
                                                                <TableCell>
                                                                    <div className="flex items-center gap-2">
                                                                        <Input
                                                                            aria-label={`Marks for ${student.firstName} ${student.lastName}`}
                                                                            type="number"
                                                                            min="0"
                                                                            max={
                                                                                maxMarks
                                                                            }
                                                                            step="0.01"
                                                                            value={
                                                                                entry.obtainedMarks
                                                                            }
                                                                            onChange={(
                                                                                event
                                                                            ) =>
                                                                                updateEntry(
                                                                                    student.studentId,
                                                                                    "obtainedMarks",
                                                                                    event
                                                                                        .target
                                                                                        .value
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                isSaving
                                                                            }
                                                                            className={cn(
                                                                                "w-28 rounded-lg",
                                                                                dirty &&
                                                                                    "border-amber-400 bg-amber-50"
                                                                            )}
                                                                            placeholder="-"
                                                                        />
                                                                        <span className="text-xs text-slate-500">
                                                                            /{" "}
                                                                            {formatNumber(
                                                                                maxMarks
                                                                            )}
                                                                        </span>
                                                                    </div>
                                                                </TableCell>
                                                                <TableCell>
                                                                    {formatPercentage(
                                                                        student.percentage
                                                                    )}
                                                                </TableCell>
                                                                <TableCell>
                                                                    <span className="font-medium text-slate-900">
                                                                        {student.grade ??
                                                                            "-"}
                                                                    </span>
                                                                </TableCell>
                                                                <TableCell>
                                                                    {getResultBadge(
                                                                        student.result,
                                                                        student.isPassed
                                                                    )}
                                                                </TableCell>
                                                                <TableCell>
                                                                    <Input
                                                                        aria-label={`Remarks for ${student.firstName} ${student.lastName}`}
                                                                        value={
                                                                            entry.remarks
                                                                        }
                                                                        onChange={(
                                                                            event
                                                                        ) =>
                                                                            updateEntry(
                                                                                student.studentId,
                                                                                "remarks",
                                                                                event
                                                                                    .target
                                                                                    .value
                                                                            )
                                                                        }
                                                                        maxLength={
                                                                            1000
                                                                        }
                                                                        disabled={
                                                                            isSaving
                                                                        }
                                                                        className="min-w-56 rounded-lg"
                                                                        placeholder="Optional remarks"
                                                                    />
                                                                </TableCell>
                                                            </TableRow>
                                                        );
                                                    }
                                                )}

                                                {resultStudents.length ===
                                                    0 && (
                                                    <TableRow>
                                                        <TableCell
                                                            colSpan={6}
                                                            className="py-12 text-center text-slate-500"
                                                        >
                                                            No active
                                                            students are
                                                            enrolled in this
                                                            class for the
                                                            selected academic
                                                            session.
                                                        </TableCell>
                                                    </TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </>
                            )}
                        </>
                    )}
            </div>
        </div>
    );
}
