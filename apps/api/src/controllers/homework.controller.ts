import type { Request, Response } from "express";
import { and, asc, desc, eq, sql } from "drizzle-orm";

import {
    academicSessions,
    classes,
    employees,
    homework,
    sections,
    subjects,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import type {
    CreateHomeworkInput,
    HomeworkListQuery,
    UpdateHomeworkInput,
} from "../validators/homework.validator.js";

type Database = ReturnType<typeof getDatabase>;

function homeworkSelection() {
    return {
        id: homework.id,
        academicSessionId: homework.academicSessionId,
        academicSessionName: academicSessions.name,
        classId: homework.classId,
        className: classes.name,
        sectionId: homework.sectionId,
        sectionName: sections.name,
        subjectId: homework.subjectId,
        subjectName: subjects.name,
        assignedBy: homework.assignedBy,
        assignedByName: sql<string>`trim(concat(${employees.firstName}, ' ', coalesce(${employees.lastName}, '')))`,
        assignedByEmployeeNumber: employees.employeeNumber,
        title: homework.title,
        description: homework.description,
        assignedDate: homework.assignedDate,
        dueDate: homework.dueDate,
        attachmentUrl: homework.attachmentUrl,
        status: homework.status,
        createdAt: homework.createdAt,
        updatedAt: homework.updatedAt,
    };
}

async function findHomework(
    db: Database,
    tenantId: string,
    homeworkId: string
) {
    const [record] = await db
        .select(homeworkSelection())
        .from(homework)
        .innerJoin(
            academicSessions,
            and(
                eq(
                    homework.academicSessionId,
                    academicSessions.id
                ),
                eq(academicSessions.tenantId, tenantId)
            )
        )
        .innerJoin(
            classes,
            and(
                eq(homework.classId, classes.id),
                eq(classes.tenantId, tenantId)
            )
        )
        .innerJoin(
            sections,
            and(
                eq(homework.sectionId, sections.id),
                eq(sections.tenantId, tenantId)
            )
        )
        .innerJoin(
            subjects,
            and(
                eq(homework.subjectId, subjects.id),
                eq(subjects.tenantId, tenantId)
            )
        )
        .innerJoin(
            employees,
            and(
                eq(homework.assignedBy, employees.id),
                eq(employees.tenantId, tenantId)
            )
        )
        .where(
            and(
                eq(homework.id, homeworkId),
                eq(homework.tenantId, tenantId)
            )
        )
        .limit(1);

    return record;
}

function emptyToNull(value: string | null | undefined) {
    return typeof value === "string" && value.trim()
        ? value.trim()
        : null;
}

export async function getHomeworkOptions(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();

        const [
            sessionRows,
            classRows,
            sectionRows,
            subjectRows,
            employeeRows,
        ] = await Promise.all([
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
                    id: sections.id,
                    classId: sections.classId,
                    academicSessionId: sections.academicSessionId,
                    name: sections.name,
                    capacity: sections.capacity,
                })
                .from(sections)
                .where(eq(sections.tenantId, tenantId))
                .orderBy(asc(sections.name)),
            db
                .select({
                    id: subjects.id,
                    name: subjects.name,
                    code: subjects.code,
                })
                .from(subjects)
                .where(eq(subjects.tenantId, tenantId))
                .orderBy(asc(subjects.name)),
            db
                .select({
                    id: employees.id,
                    employeeNumber: employees.employeeNumber,
                    firstName: employees.firstName,
                    lastName: employees.lastName,
                    designation: employees.designation,
                    isActive: employees.isActive,
                })
                .from(employees)
                .where(eq(employees.tenantId, tenantId))
                .orderBy(
                    asc(employees.firstName),
                    asc(employees.lastName)
                ),
        ]);

        return res.status(200).json({
            success: true,
            message: "Homework options fetched successfully",
            data: {
                academicSessions: sessionRows,
                classes: classRows,
                sections: sectionRows,
                subjects: subjectRows,
                employees: employeeRows,
            },
        });
    } catch (error) {
        console.error("Get homework options error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch homework options",
        });
    }
}

export async function getHomework(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const query = (res.locals.validatedQuery ??
            {}) as HomeworkListQuery;
        const conditions = [eq(homework.tenantId, tenantId)];

        if (query.classId) {
            conditions.push(eq(homework.classId, query.classId));
        }

        if (query.sectionId) {
            conditions.push(eq(homework.sectionId, query.sectionId));
        }

        if (query.subjectId) {
            conditions.push(eq(homework.subjectId, query.subjectId));
        }

        if (query.date) {
            conditions.push(eq(homework.assignedDate, query.date));
        }

        const db = getDatabase();

        const rows = await db
            .select(homeworkSelection())
            .from(homework)
            .innerJoin(
                academicSessions,
                and(
                    eq(
                        homework.academicSessionId,
                        academicSessions.id
                    ),
                    eq(academicSessions.tenantId, tenantId)
                )
            )
            .innerJoin(
                classes,
                and(
                    eq(homework.classId, classes.id),
                    eq(classes.tenantId, tenantId)
                )
            )
            .innerJoin(
                sections,
                and(
                    eq(homework.sectionId, sections.id),
                    eq(sections.tenantId, tenantId)
                )
            )
            .innerJoin(
                subjects,
                and(
                    eq(homework.subjectId, subjects.id),
                    eq(subjects.tenantId, tenantId)
                )
            )
            .innerJoin(
                employees,
                and(
                    eq(homework.assignedBy, employees.id),
                    eq(employees.tenantId, tenantId)
                )
            )
            .where(and(...conditions))
            .orderBy(
                desc(homework.assignedDate),
                desc(homework.createdAt)
            );

        return res.status(200).json({
            success: true,
            message: "Homework fetched successfully",
            data: rows,
        });
    } catch (error) {
        console.error("Get homework error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch homework",
        });
    }
}

export async function getHomeworkById(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();
        const { id: homeworkId } = res.locals.validatedParams as {
            id: string;
        };
        const record = await findHomework(db, tenantId, homeworkId);

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Homework not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Homework fetched successfully",
            data: record,
        });
    } catch (error) {
        console.error("Get homework by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch homework",
        });
    }
}

export async function createHomework(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const data = req.body as CreateHomeworkInput;
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [session] = await tx
                .select({ id: academicSessions.id })
                .from(academicSessions)
                .where(
                    and(
                        eq(
                            academicSessions.id,
                            data.academicSessionId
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
                        eq(classes.id, data.classId),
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

            const [section] = await tx
                .select({
                    id: sections.id,
                    classId: sections.classId,
                    academicSessionId:
                        sections.academicSessionId,
                })
                .from(sections)
                .where(
                    and(
                        eq(sections.id, data.sectionId),
                        eq(sections.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!section) {
                return {
                    error: {
                        status: 404,
                        message: "Section not found",
                    },
                } as const;
            }

            if (
                section.classId !== data.classId ||
                section.academicSessionId !==
                    data.academicSessionId
            ) {
                return {
                    error: {
                        status: 400,
                        message:
                            "Section does not belong to the selected class and academic session",
                    },
                } as const;
            }

            const [subject] = await tx
                .select({ id: subjects.id })
                .from(subjects)
                .where(
                    and(
                        eq(subjects.id, data.subjectId),
                        eq(subjects.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!subject) {
                return {
                    error: {
                        status: 404,
                        message: "Subject not found",
                    },
                } as const;
            }

            const [employee] = await tx
                .select({ id: employees.id })
                .from(employees)
                .where(
                    and(
                        eq(employees.id, data.assignedBy),
                        eq(employees.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!employee) {
                return {
                    error: {
                        status: 404,
                        message:
                            "Assigned employee not found for this school. Select an employee from this school before saving homework.",
                    },
                } as const;
            }

            const [created] = await tx
                .insert(homework)
                .values({
                    tenantId,
                    academicSessionId: data.academicSessionId,
                    classId: data.classId,
                    sectionId: data.sectionId,
                    subjectId: data.subjectId,
                    assignedBy: data.assignedBy,
                    title: data.title,
                    description: emptyToNull(data.description),
                    assignedDate: data.assignedDate,
                    dueDate: data.dueDate,
                    attachmentUrl: data.attachmentUrl ?? null,
                    status: data.status ?? "published",
                })
                .returning({ id: homework.id });

            return { homeworkId: created.id };
        });

        if ("error" in result && result.error) {
            return res.status(result.error.status).json({
                success: false,
                message: result.error.message,
            });
        }

        const created = await findHomework(
            db,
            tenantId,
            result.homeworkId
        );

        if (!created) {
            return res.status(500).json({
                success: false,
                message: "Failed to load the created homework",
            });
        }

        return res.status(201).json({
            success: true,
            message: "Homework created successfully",
            data: created,
        });
    } catch (error) {
        console.error("Create homework error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create homework",
        });
    }
}

export async function updateHomework(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const data = req.body as UpdateHomeworkInput;
        const { id: homeworkId } = res.locals.validatedParams as {
            id: string;
        };
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [existing] = await tx
                .select()
                .from(homework)
                .where(
                    and(
                        eq(homework.id, homeworkId),
                        eq(homework.tenantId, tenantId)
                    )
                )
                .limit(1)
                .for("update");

            if (!existing) {
                return {
                    error: {
                        status: 404,
                        message: "Homework not found",
                    },
                } as const;
            }

            const effective = {
                academicSessionId:
                    data.academicSessionId ??
                    existing.academicSessionId,
                classId: data.classId ?? existing.classId,
                sectionId: data.sectionId ?? existing.sectionId,
                subjectId: data.subjectId ?? existing.subjectId,
                assignedBy: data.assignedBy ?? existing.assignedBy,
                assignedDate:
                    data.assignedDate ?? existing.assignedDate,
                dueDate: data.dueDate ?? existing.dueDate,
            };

            if (effective.dueDate < effective.assignedDate) {
                return {
                    error: {
                        status: 400,
                        message:
                            "Due date cannot be before the assigned date",
                    },
                } as const;
            }

            const [session] = await tx
                .select({ id: academicSessions.id })
                .from(academicSessions)
                .where(
                    and(
                        eq(
                            academicSessions.id,
                            effective.academicSessionId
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
                        eq(classes.id, effective.classId),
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

            const [section] = await tx
                .select({
                    id: sections.id,
                    classId: sections.classId,
                    academicSessionId:
                        sections.academicSessionId,
                })
                .from(sections)
                .where(
                    and(
                        eq(sections.id, effective.sectionId),
                        eq(sections.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!section) {
                return {
                    error: {
                        status: 404,
                        message: "Section not found",
                    },
                } as const;
            }

            if (
                section.classId !== effective.classId ||
                section.academicSessionId !==
                    effective.academicSessionId
            ) {
                return {
                    error: {
                        status: 400,
                        message:
                            "Section does not belong to the selected class and academic session",
                    },
                } as const;
            }

            const [subject] = await tx
                .select({ id: subjects.id })
                .from(subjects)
                .where(
                    and(
                        eq(subjects.id, effective.subjectId),
                        eq(subjects.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!subject) {
                return {
                    error: {
                        status: 404,
                        message: "Subject not found",
                    },
                } as const;
            }

            const [employee] = await tx
                .select({ id: employees.id })
                .from(employees)
                .where(
                    and(
                        eq(employees.id, effective.assignedBy),
                        eq(employees.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!employee) {
                return {
                    error: {
                        status: 404,
                        message:
                            "Assigned employee not found for this school. Select an employee from this school before saving homework.",
                    },
                } as const;
            }

            await tx
                .update(homework)
                .set({
                    ...(data.academicSessionId !== undefined && {
                        academicSessionId: data.academicSessionId,
                    }),
                    ...(data.classId !== undefined && {
                        classId: data.classId,
                    }),
                    ...(data.sectionId !== undefined && {
                        sectionId: data.sectionId,
                    }),
                    ...(data.subjectId !== undefined && {
                        subjectId: data.subjectId,
                    }),
                    ...(data.assignedBy !== undefined && {
                        assignedBy: data.assignedBy,
                    }),
                    ...(data.title !== undefined && {
                        title: data.title,
                    }),
                    ...(data.description !== undefined && {
                        description: emptyToNull(data.description),
                    }),
                    ...(data.assignedDate !== undefined && {
                        assignedDate: data.assignedDate,
                    }),
                    ...(data.dueDate !== undefined && {
                        dueDate: data.dueDate,
                    }),
                    ...(data.attachmentUrl !== undefined && {
                        attachmentUrl: data.attachmentUrl,
                    }),
                    ...(data.status !== undefined && {
                        status: data.status,
                    }),
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(homework.id, homeworkId),
                        eq(homework.tenantId, tenantId)
                    )
                );

            return { homeworkId };
        });

        if ("error" in result && result.error) {
            return res.status(result.error.status).json({
                success: false,
                message: result.error.message,
            });
        }

        const updated = await findHomework(
            db,
            tenantId,
            result.homeworkId
        );

        if (!updated) {
            return res.status(500).json({
                success: false,
                message: "Failed to load the updated homework",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Homework updated successfully",
            data: updated,
        });
    } catch (error) {
        console.error("Update homework error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update homework",
        });
    }
}

export async function deleteHomework(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();
        const { id: homeworkId } = res.locals.validatedParams as {
            id: string;
        };

        const [deleted] = await db
            .delete(homework)
            .where(
                and(
                    eq(homework.id, homeworkId),
                    eq(homework.tenantId, tenantId)
                )
            )
            .returning({ id: homework.id });

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Homework not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Homework deleted successfully",
            data: deleted,
        });
    } catch (error) {
        console.error("Delete homework error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete homework",
        });
    }
}
