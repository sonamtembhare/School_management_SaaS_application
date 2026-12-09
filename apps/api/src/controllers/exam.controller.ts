import type { Request, Response } from "express";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import {
    academicSessions,
    classes,
    examinations,
    marks,
    sections,
    studentEnrollments,
    students,
    subjects,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import {
    calculateExamResult,
    roundPercentage,
} from "../utils/grading.js";

type Database = ReturnType<typeof getDatabase>;

type MarkEntry = {
    studentId?: unknown;
    obtainedMarks?: unknown;
    remarks?: unknown;
};

const examStatuses = ["upcoming", "ongoing", "completed"] as const;

function isUniqueViolationError(error: unknown): boolean {
    let current: unknown = error;

    while (typeof current === "object" && current !== null) {
        const value = current as {
            code?: unknown;
            cause?: unknown;
        };

        if (value.code === "23505") {
            return true;
        }

        current = value.cause;
    }

    return false;
}

function roundToTwo(value: number): number {
    return Math.round(value * 100) / 100;
}

function isValidDateString(value: unknown): value is string {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const parsed = new Date(`${value}T00:00:00.000Z`);

    return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === value
    );
}

function serializeExam<
    T extends { maxMarks: string; passingMarks: string },
>(
    exam: T
): Omit<T, "maxMarks" | "passingMarks"> & {
    maxMarks: number;
    passingMarks: number;
} {
    return {
        ...exam,
        maxMarks: Number(exam.maxMarks),
        passingMarks: Number(exam.passingMarks),
    };
}

function examSelection(tenantId: string) {
    const marksCount = sql<number>`(
        select count(*)::int
        from ${marks}
        where ${marks.examinationId} = ${examinations.id}
          and ${marks.tenantId} = ${tenantId}
    )`;

    return {
        id: examinations.id,
        name: examinations.name,
        description: examinations.description,
        academicSessionId: examinations.academicSessionId,
        academicSessionName: academicSessions.name,
        classId: examinations.classId,
        className: classes.name,
        subjectId: examinations.subjectId,
        subjectName: subjects.name,
        examDate: examinations.startDate,
        endDate: examinations.endDate,
        maxMarks: examinations.maxMarks,
        passingMarks: examinations.passingMarks,
        status: examinations.status,
        marksCount,
        createdAt: examinations.createdAt,
        updatedAt: examinations.updatedAt,
    };
}

async function findExam(
    db: Database,
    tenantId: string,
    examId: string
) {
    const [exam] = await db
        .select(examSelection(tenantId))
        .from(examinations)
        .innerJoin(
            academicSessions,
            and(
                eq(
                    examinations.academicSessionId,
                    academicSessions.id
                ),
                eq(academicSessions.tenantId, tenantId)
            )
        )
        .innerJoin(
            classes,
            and(
                eq(examinations.classId, classes.id),
                eq(classes.tenantId, tenantId)
            )
        )
        .innerJoin(
            subjects,
            and(
                eq(examinations.subjectId, subjects.id),
                eq(subjects.tenantId, tenantId)
            )
        )
        .where(
            and(
                eq(examinations.id, examId),
                eq(examinations.tenantId, tenantId)
            )
        )
        .limit(1);

    return exam;
}

export async function getExamOptions(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();

        const [sessionRows, classRows, subjectRows] = await Promise.all([
            db
                .select({
                    id: academicSessions.id,
                    name: academicSessions.name,
                    startDate: academicSessions.startDate,
                    endDate: academicSessions.endDate,
                    isCurrent: academicSessions.isCurrent,
                })
                .from(academicSessions)
                .where(eq(academicSessions.tenantId, tenantId))
                .orderBy(desc(academicSessions.startDate)),
            db
                .select({
                    id: classes.id,
                    name: classes.name,
                    numericValue: classes.numericValue,
                })
                .from(classes)
                .where(eq(classes.tenantId, tenantId))
                .orderBy(asc(classes.numericValue), asc(classes.name)),
            db
                .select({
                    id: subjects.id,
                    name: subjects.name,
                    code: subjects.code,
                })
                .from(subjects)
                .where(eq(subjects.tenantId, tenantId))
                .orderBy(asc(subjects.name)),
        ]);

        return res.status(200).json({
            success: true,
            message: "Exam options fetched successfully",
            data: {
                academicSessions: sessionRows,
                classes: classRows,
                subjects: subjectRows,
            },
        });
    } catch (error) {
        console.error("Get exam options error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch exam options",
        });
    }
}

export async function getExams(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();
        const conditions = [eq(examinations.tenantId, tenantId)];

        const academicSessionId = req.query.academicSessionId;
        const classId = req.query.classId;
        const subjectId = req.query.subjectId;

        if (
            typeof academicSessionId === "string" &&
            academicSessionId
        ) {
            conditions.push(
                eq(
                    examinations.academicSessionId,
                    academicSessionId
                )
            );
        }

        if (typeof classId === "string" && classId) {
            conditions.push(eq(examinations.classId, classId));
        }

        if (typeof subjectId === "string" && subjectId) {
            conditions.push(eq(examinations.subjectId, subjectId));
        }

        const rows = await db
            .select(examSelection(tenantId))
            .from(examinations)
            .innerJoin(
                academicSessions,
                and(
                    eq(
                        examinations.academicSessionId,
                        academicSessions.id
                    ),
                    eq(academicSessions.tenantId, tenantId)
                )
            )
            .innerJoin(
                classes,
                and(
                    eq(examinations.classId, classes.id),
                    eq(classes.tenantId, tenantId)
                )
            )
            .innerJoin(
                subjects,
                and(
                    eq(examinations.subjectId, subjects.id),
                    eq(subjects.tenantId, tenantId)
                )
            )
            .where(and(...conditions))
            .orderBy(
                desc(examinations.startDate),
                desc(examinations.createdAt)
            );

        return res.status(200).json({
            success: true,
            message: "Exams fetched successfully",
            data: rows.map(serializeExam),
        });
    } catch (error) {
        console.error("Get exams error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch exams",
        });
    }
}

export async function getExamById(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;
        const examId = req.params.id;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        if (typeof examId !== "string" || !examId) {
            return res.status(400).json({
                success: false,
                message: "Valid exam ID is required",
            });
        }

        const db = getDatabase();
        const exam = await findExam(db, tenantId, examId);

        if (!exam) {
            return res.status(404).json({
                success: false,
                message: "Exam not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exam fetched successfully",
            data: serializeExam(exam),
        });
    } catch (error) {
        console.error("Get exam by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch exam",
        });
    }
}

export async function createExam(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const {
            name,
            academicSessionId,
            classId,
            subjectId,
            examDate,
            maxMarks,
            passingMarks,
            description,
            status,
        } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            name.trim().length > 150
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid exam name is required",
            });
        }

        if (
            typeof academicSessionId !== "string" ||
            typeof classId !== "string" ||
            typeof subjectId !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Academic session, class and subject are required",
            });
        }

        if (!isValidDateString(examDate)) {
            return res.status(400).json({
                success: false,
                message: "Valid exam date is required",
            });
        }

        const normalizedMaxMarks = roundToTwo(Number(maxMarks));
        const normalizedPassingMarks = roundToTwo(
            Number(passingMarks)
        );

        if (
            !Number.isFinite(normalizedMaxMarks) ||
            normalizedMaxMarks <= 0 ||
            normalizedMaxMarks > 9999.99
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Maximum marks must be greater than zero and no more than 9999.99",
            });
        }

        if (
            !Number.isFinite(normalizedPassingMarks) ||
            normalizedPassingMarks < 0 ||
            normalizedPassingMarks > normalizedMaxMarks
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Passing marks must be between zero and the maximum marks",
            });
        }

        const normalizedStatus =
            typeof status === "string" ? status : "upcoming";

        if (
            !examStatuses.includes(
                normalizedStatus as (typeof examStatuses)[number]
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid exam status",
            });
        }

        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [session] = await tx
                .select({ id: academicSessions.id })
                .from(academicSessions)
                .where(
                    and(
                        eq(
                            academicSessions.id,
                            academicSessionId
                        ),
                        eq(academicSessions.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!session) {
                return {
                    error: {
                        status: 404,
                        message: "Academic session not found",
                    },
                } as const;
            }

            const [classRecord] = await tx
                .select({ id: classes.id })
                .from(classes)
                .where(
                    and(
                        eq(classes.id, classId),
                        eq(classes.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!classRecord) {
                return {
                    error: {
                        status: 404,
                        message: "Class not found",
                    },
                } as const;
            }

            const [subjectRecord] = await tx
                .select({ id: subjects.id })
                .from(subjects)
                .where(
                    and(
                        eq(subjects.id, subjectId),
                        eq(subjects.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!subjectRecord) {
                return {
                    error: {
                        status: 404,
                        message: "Subject not found",
                    },
                } as const;
            }

            const [exam] = await tx
                .insert(examinations)
                .values({
                    tenantId,
                    academicSessionId,
                    classId,
                    subjectId,
                    name: name.trim(),
                    description:
                        typeof description === "string" &&
                        description.trim()
                            ? description.trim()
                            : null,
                    startDate: examDate,
                    endDate: examDate,
                    maxMarks: normalizedMaxMarks.toFixed(2),
                    passingMarks:
                        normalizedPassingMarks.toFixed(2),
                    status: normalizedStatus,
                })
                .returning();

            return { examId: exam.id };
        });

        if ("error" in result && result.error) {
            return res.status(result.error.status).json({
                success: false,
                message: result.error.message,
            });
        }

        const createdExam = await findExam(db, tenantId, result.examId);

        if (!createdExam) {
            return res.status(500).json({
                success: false,
                message: "Failed to load the created exam",
            });
        }

        return res.status(201).json({
            success: true,
            message: "Exam created successfully",
            data: serializeExam(createdExam),
        });
    } catch (error) {
        console.error("Create exam error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create exam",
        });
    }
}

export async function updateExam(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;
        const examId = req.params.id;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        if (typeof examId !== "string" || !examId) {
            return res.status(400).json({
                success: false,
                message: "Valid exam ID is required",
            });
        }

        const {
            name,
            academicSessionId,
            classId,
            subjectId,
            examDate,
            maxMarks,
            passingMarks,
            description,
            status,
        } = req.body;

        if (
            name !== undefined &&
            (typeof name !== "string" ||
                !name.trim() ||
                name.trim().length > 150)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid exam name is required",
            });
        }

        if (examDate !== undefined && !isValidDateString(examDate)) {
            return res.status(400).json({
                success: false,
                message: "Valid exam date is required",
            });
        }

        if (
            description !== undefined &&
            description !== null &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid exam description",
            });
        }

        if (
            status !== undefined &&
            !examStatuses.includes(
                status as (typeof examStatuses)[number]
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid exam status",
            });
        }

        const normalizedMaxMarks =
            maxMarks !== undefined
                ? roundToTwo(Number(maxMarks))
                : undefined;
        const normalizedPassingMarks =
            passingMarks !== undefined
                ? roundToTwo(Number(passingMarks))
                : undefined;

        if (
            normalizedMaxMarks !== undefined &&
            (!Number.isFinite(normalizedMaxMarks) ||
                normalizedMaxMarks <= 0 ||
                normalizedMaxMarks > 9999.99)
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Maximum marks must be greater than zero and no more than 9999.99",
            });
        }

        if (
            normalizedPassingMarks !== undefined &&
            (!Number.isFinite(normalizedPassingMarks) ||
                normalizedPassingMarks < 0 ||
                normalizedPassingMarks > 9999.99)
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Passing marks must be between zero and 9999.99",
            });
        }

        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [exam] = await tx
                .select()
                .from(examinations)
                .where(
                    and(
                        eq(examinations.id, examId),
                        eq(examinations.tenantId, tenantId)
                    )
                )
                .limit(1)
                .for("update");

            if (!exam) {
                return {
                    error: {
                        status: 404,
                        message: "Exam not found",
                    },
                } as const;
            }

            const effectiveMaxMarks =
                normalizedMaxMarks ??
                roundToTwo(Number(exam.maxMarks));
            const effectivePassingMarks =
                normalizedPassingMarks ??
                roundToTwo(Number(exam.passingMarks));

            if (effectivePassingMarks > effectiveMaxMarks) {
                return {
                    error: {
                        status: 400,
                        message:
                            "Passing marks cannot exceed maximum marks",
                    },
                } as const;
            }

            const [markCount] = await tx
                .select({
                    count: sql<number>`count(*)::int`,
                })
                .from(marks)
                .where(
                    and(
                        eq(marks.tenantId, tenantId),
                        eq(marks.examinationId, examId)
                    )
                );

            const hasMarks = (markCount?.count ?? 0) > 0;

            if (hasMarks) {
                if (
                    academicSessionId !== undefined &&
                    academicSessionId !== exam.academicSessionId
                ) {
                    return {
                        error: {
                            status: 409,
                            message:
                                "Academic session cannot be changed after marks have been entered",
                        },
                    } as const;
                }

                if (
                    classId !== undefined &&
                    classId !== exam.classId
                ) {
                    return {
                        error: {
                            status: 409,
                            message:
                                "Class cannot be changed after marks have been entered",
                        },
                    } as const;
                }

                if (
                    subjectId !== undefined &&
                    subjectId !== exam.subjectId
                ) {
                    return {
                        error: {
                            status: 409,
                            message:
                                "Subject cannot be changed after marks have been entered",
                        },
                    } as const;
                }

                if (
                    normalizedMaxMarks !== undefined &&
                    normalizedMaxMarks !==
                        roundToTwo(Number(exam.maxMarks))
                ) {
                    return {
                        error: {
                            status: 409,
                            message:
                                "Maximum marks cannot be changed after marks have been entered",
                        },
                    } as const;
                }
            }

            if (academicSessionId !== undefined) {
                const [session] = await tx
                    .select({ id: academicSessions.id })
                    .from(academicSessions)
                    .where(
                        and(
                            eq(
                                academicSessions.id,
                                academicSessionId
                            ),
                            eq(
                                academicSessions.tenantId,
                                tenantId
                            )
                        )
                    )
                    .limit(1);

                if (!session) {
                    return {
                        error: {
                            status: 404,
                            message: "Academic session not found",
                        },
                    } as const;
                }
            }

            if (classId !== undefined) {
                const [classRecord] = await tx
                    .select({ id: classes.id })
                    .from(classes)
                    .where(
                        and(
                            eq(classes.id, classId),
                            eq(classes.tenantId, tenantId)
                        )
                    )
                    .limit(1);

                if (!classRecord) {
                    return {
                        error: {
                            status: 404,
                            message: "Class not found",
                        },
                    } as const;
                }
            }

            if (subjectId !== undefined) {
                const [subjectRecord] = await tx
                    .select({ id: subjects.id })
                    .from(subjects)
                    .where(
                        and(
                            eq(subjects.id, subjectId),
                            eq(subjects.tenantId, tenantId)
                        )
                    )
                    .limit(1);

                if (!subjectRecord) {
                    return {
                        error: {
                            status: 404,
                            message: "Subject not found",
                        },
                    } as const;
                }
            }

            const [updated] = await tx
                .update(examinations)
                .set({
                    ...(name !== undefined && {
                        name: name.trim(),
                    }),
                    ...(description !== undefined && {
                        description:
                            typeof description === "string" &&
                            description.trim()
                                ? description.trim()
                                : null,
                    }),
                    ...(academicSessionId !== undefined && {
                        academicSessionId,
                    }),
                    ...(classId !== undefined && { classId }),
                    ...(subjectId !== undefined && { subjectId }),
                    ...(examDate !== undefined && {
                        startDate: examDate,
                        endDate: examDate,
                    }),
                    ...(normalizedMaxMarks !== undefined && {
                        maxMarks: normalizedMaxMarks.toFixed(2),
                    }),
                    ...(normalizedPassingMarks !== undefined && {
                        passingMarks:
                            normalizedPassingMarks.toFixed(2),
                    }),
                    ...(status !== undefined && { status }),
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(examinations.id, examId),
                        eq(examinations.tenantId, tenantId)
                    )
                )
                .returning();

            return { examId: updated.id };
        });

        if ("error" in result && result.error) {
            return res.status(result.error.status).json({
                success: false,
                message: result.error.message,
            });
        }

        const updatedExam = await findExam(db, tenantId, result.examId);

        if (!updatedExam) {
            return res.status(500).json({
                success: false,
                message: "Failed to load the updated exam",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exam updated successfully",
            data: serializeExam(updatedExam),
        });
    } catch (error) {
        console.error("Update exam error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update exam",
        });
    }
}

export async function deleteExam(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;
        const examId = req.params.id;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        if (typeof examId !== "string" || !examId) {
            return res.status(400).json({
                success: false,
                message: "Valid exam ID is required",
            });
        }

        const db = getDatabase();

        const [deleted] = await db
            .delete(examinations)
            .where(
                and(
                    eq(examinations.id, examId),
                    eq(examinations.tenantId, tenantId)
                )
            )
            .returning({ id: examinations.id });

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Exam not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exam deleted successfully",
            data: deleted,
        });
    } catch (error) {
        console.error("Delete exam error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete exam",
        });
    }
}

export async function createSubject(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const { name, code, description } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            name.trim().length > 150
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid subject name is required",
            });
        }

        const db = getDatabase();

        const [existing] = await db
            .select({ id: subjects.id })
            .from(subjects)
            .where(
                and(
                    eq(subjects.tenantId, tenantId),
                    eq(subjects.name, name.trim())
                )
            )
            .limit(1);

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "A subject with this name already exists",
            });
        }

        const [subject] = await db
            .insert(subjects)
            .values({
                tenantId,
                name: name.trim(),
                code:
                    typeof code === "string" && code.trim()
                        ? code.trim()
                        : null,
                description:
                    typeof description === "string" &&
                    description.trim()
                        ? description.trim()
                        : null,
            })
            .returning();

        return res.status(201).json({
            success: true,
            message: "Subject created successfully",
            data: subject,
        });
    } catch (error) {
        console.error("Create subject error:", error);

        if (isUniqueViolationError(error)) {
            return res.status(409).json({
                success: false,
                message: "A subject with this name already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create subject",
        });
    }
}

export async function getExamResults(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;
        const examId = req.params.id;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        if (typeof examId !== "string" || !examId) {
            return res.status(400).json({
                success: false,
                message: "Valid exam ID is required",
            });
        }

        const db = getDatabase();
        const examRecord = await findExam(db, tenantId, examId);

        if (!examRecord) {
            return res.status(404).json({
                success: false,
                message: "Exam not found",
            });
        }

        const exam = serializeExam(examRecord);

        const rows = await db
            .select({
                enrollmentId: studentEnrollments.id,
                studentId: students.id,
                admissionNumber: students.admissionNumber,
                firstName: students.firstName,
                lastName: students.lastName,
                rollNumber: studentEnrollments.rollNumber,
                sectionName: sections.name,
                markId: marks.id,
                obtainedMarks: marks.obtainedMarks,
                remarks: marks.remarks,
            })
            .from(studentEnrollments)
            .innerJoin(
                students,
                and(
                    eq(studentEnrollments.studentId, students.id),
                    eq(students.tenantId, tenantId)
                )
            )
            .innerJoin(
                sections,
                and(
                    eq(studentEnrollments.sectionId, sections.id),
                    eq(sections.tenantId, tenantId)
                )
            )
            .leftJoin(
                marks,
                and(
                    eq(marks.examinationId, exam.id),
                    eq(
                        marks.studentId,
                        studentEnrollments.studentId
                    ),
                    eq(marks.tenantId, tenantId)
                )
            )
            .where(
                and(
                    eq(studentEnrollments.tenantId, tenantId),
                    eq(
                        studentEnrollments.academicSessionId,
                        exam.academicSessionId
                    ),
                    eq(studentEnrollments.classId, exam.classId),
                    eq(studentEnrollments.status, "active")
                )
            )
            .orderBy(
                asc(sections.name),
                asc(studentEnrollments.rollNumber),
                asc(students.firstName),
                asc(students.lastName)
            );

        const studentResults = rows.map((row) => {
            if (
                row.obtainedMarks === null ||
                row.obtainedMarks === undefined
            ) {
                return {
                    ...row,
                    obtainedMarks: null,
                    percentage: null,
                    grade: null,
                    result: "PENDING" as const,
                    isPassed: null,
                };
            }

            const obtainedMarks = Number(row.obtainedMarks);
            const calculated = calculateExamResult(
                obtainedMarks,
                exam.maxMarks,
                exam.passingMarks
            );

            return {
                ...row,
                obtainedMarks,
                ...calculated,
            };
        });

        let enteredCount = 0;
        let passedCount = 0;
        let failedCount = 0;
        let percentageTotal = 0;
        let highestPercentage = 0;
        let lowestPercentage = 0;

        for (const student of studentResults) {
            if (
                student.obtainedMarks === null ||
                student.percentage === null
            ) {
                continue;
            }

            enteredCount += 1;
            percentageTotal += student.percentage;

            if (
                enteredCount === 1 ||
                student.percentage < lowestPercentage
            ) {
                lowestPercentage = student.percentage;
            }

            if (student.percentage > highestPercentage) {
                highestPercentage = student.percentage;
            }

            if (student.isPassed) {
                passedCount += 1;
            } else {
                failedCount += 1;
            }
        }

        const averagePercentage =
            enteredCount > 0
                ? roundPercentage(percentageTotal / enteredCount)
                : 0;
        const passPercentage =
            enteredCount > 0
                ? roundPercentage(
                      (passedCount / enteredCount) * 100
                  )
                : 0;

        return res.status(200).json({
            success: true,
            message: "Exam results fetched successfully",
            data: {
                exam,
                students: studentResults,
                summary: {
                    totalStudents: studentResults.length,
                    enteredCount,
                    pendingCount:
                        studentResults.length - enteredCount,
                    passedCount,
                    failedCount,
                    averagePercentage,
                    highestPercentage,
                    lowestPercentage,
                    passPercentage,
                },
            },
        });
    } catch (error) {
        console.error("Get exam results error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch exam results",
        });
    }
}

export async function saveExamMarks(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;
        const examId = req.params.id;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        if (typeof examId !== "string" || !examId) {
            return res.status(400).json({
                success: false,
                message: "Valid exam ID is required",
            });
        }

        const markEntries = Array.isArray(req.body?.marks)
            ? (req.body.marks as MarkEntry[])
            : null;

        if (!markEntries || markEntries.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one marks entry is required",
            });
        }

        if (markEntries.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Too many marks entries in one request",
            });
        }

        const seenStudentIds = new Set<string>();

        for (const entry of markEntries) {
            if (
                typeof entry.studentId !== "string" ||
                !entry.studentId
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Every marks entry requires a student",
                });
            }

            if (seenStudentIds.has(entry.studentId)) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Duplicate student entries are not allowed",
                });
            }

            seenStudentIds.add(entry.studentId);

            if (
                entry.remarks !== undefined &&
                entry.remarks !== null &&
                typeof entry.remarks !== "string"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid marks remarks",
                });
            }
        }

        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [exam] = await tx
                .select({
                    id: examinations.id,
                    academicSessionId:
                        examinations.academicSessionId,
                    classId: examinations.classId,
                    subjectId: examinations.subjectId,
                    maxMarks: examinations.maxMarks,
                })
                .from(examinations)
                .where(
                    and(
                        eq(examinations.id, examId),
                        eq(examinations.tenantId, tenantId)
                    )
                )
                .limit(1)
                .for("update");

            if (!exam) {
                return {
                    error: {
                        status: 404,
                        message: "Exam not found",
                    },
                } as const;
            }

            const maxMarks = Number(exam.maxMarks);
            const normalizedEntries: Array<{
                studentId: string;
                obtainedMarks: number;
                remarks: string | null;
            }> = [];

            for (const entry of markEntries) {
                const obtainedMarks = roundToTwo(
                    Number(entry.obtainedMarks)
                );

                if (
                    !Number.isFinite(obtainedMarks) ||
                    obtainedMarks < 0
                ) {
                    return {
                        error: {
                            status: 400,
                            message:
                                "Marks cannot be negative or invalid",
                        },
                    } as const;
                }

                if (obtainedMarks > maxMarks) {
                    return {
                        error: {
                            status: 400,
                            message: `Marks cannot exceed the maximum of ${maxMarks}`,
                        },
                    } as const;
                }

                normalizedEntries.push({
                    studentId: entry.studentId as string,
                    obtainedMarks,
                    remarks:
                        typeof entry.remarks === "string" &&
                        entry.remarks.trim()
                            ? entry.remarks.trim()
                            : null,
                });
            }

            const studentIds = normalizedEntries.map(
                (entry) => entry.studentId
            );

            const enrolledStudents = await tx
                .select({
                    studentId: studentEnrollments.studentId,
                })
                .from(studentEnrollments)
                .where(
                    and(
                        eq(studentEnrollments.tenantId, tenantId),
                        eq(
                            studentEnrollments.academicSessionId,
                            exam.academicSessionId
                        ),
                        eq(
                            studentEnrollments.classId,
                            exam.classId
                        ),
                        eq(studentEnrollments.status, "active"),
                        inArray(
                            studentEnrollments.studentId,
                            studentIds
                        )
                    )
                );

            const enrolledStudentIds = new Set(
                enrolledStudents.map((student) => student.studentId)
            );

            if (
                studentIds.some(
                    (studentId) =>
                        !enrolledStudentIds.has(studentId)
                )
            ) {
                return {
                    error: {
                        status: 400,
                        message:
                            "One or more students are not enrolled in this class and academic session",
                    },
                } as const;
            }

            const saved = await tx
                .insert(marks)
                .values(
                    normalizedEntries.map((entry) => ({
                        tenantId,
                        examinationId: exam.id,
                        studentId: entry.studentId,
                        subjectId: exam.subjectId,
                        maxMarks: maxMarks.toFixed(2),
                        obtainedMarks:
                            entry.obtainedMarks.toFixed(2),
                        remarks: entry.remarks,
                    }))
                )
                .onConflictDoUpdate({
                    target: [
                        marks.tenantId,
                        marks.examinationId,
                        marks.studentId,
                    ],
                    set: {
                        subjectId: sql`excluded.subject_id`,
                        maxMarks: sql`excluded.max_marks`,
                        obtainedMarks:
                            sql`excluded.obtained_marks`,
                        remarks: sql`excluded.remarks`,
                        updatedAt: new Date(),
                    },
                })
                .returning();

            return {
                savedCount: saved.length,
                examId: exam.id,
            };
        });

        if ("error" in result && result.error) {
            return res.status(result.error.status).json({
                success: false,
                message: result.error.message,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Marks saved successfully",
            data: result,
        });
    } catch (error) {
        console.error("Save exam marks error:", error);

        if (isUniqueViolationError(error)) {
            return res.status(409).json({
                success: false,
                message:
                    "Marks already exist for one or more students in this exam",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to save marks",
        });
    }
}
