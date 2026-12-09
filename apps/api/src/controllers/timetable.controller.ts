import type { Request, Response } from "express";
import { and, asc, desc, eq, gt, lt, ne, sql } from "drizzle-orm";

import {
    academicSessions,
    classes,
    employees,
    sections,
    subjects,
    timetableEntries,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import type {
    CreateTimetableEntryInput,
    TimetableListQuery,
    UpdateTimetableEntryInput,
} from "../validators/timetable.validator.js";

type Database = ReturnType<typeof getDatabase>;
type Transaction = Parameters<
    Parameters<Database["transaction"]>[0]
>[0];

type ReferenceError = {
    status: number;
    message: string;
};

type TimetableReferenceInput = {
    academicSessionId: string;
    classId: string;
    sectionId: string;
    subjectId: string;
    teacherId: string;
};

function timetableSelection() {
    return {
        id: timetableEntries.id,
        academicSessionId: timetableEntries.academicSessionId,
        academicSessionName: academicSessions.name,
        classId: timetableEntries.classId,
        className: classes.name,
        sectionId: timetableEntries.sectionId,
        sectionName: sections.name,
        subjectId: timetableEntries.subjectId,
        subjectName: subjects.name,
        teacherId: timetableEntries.teacherId,
        teacherName: sql<string>`trim(concat(${employees.firstName}, ' ', coalesce(${employees.lastName}, '')))`,
        teacherEmployeeNumber: employees.employeeNumber,
        teacherDesignation: employees.designation,
        weekday: timetableEntries.weekday,
        startTime: timetableEntries.startTime,
        endTime: timetableEntries.endTime,
        room: timetableEntries.room,
        status: timetableEntries.status,
        createdAt: timetableEntries.createdAt,
        updatedAt: timetableEntries.updatedAt,
    };
}

async function findTimetableEntry(
    db: Database,
    tenantId: string,
    timetableEntryId: string
) {
    const [record] = await db
        .select(timetableSelection())
        .from(timetableEntries)
        .innerJoin(
            academicSessions,
            and(
                eq(
                    timetableEntries.academicSessionId,
                    academicSessions.id
                ),
                eq(academicSessions.tenantId, tenantId)
            )
        )
        .innerJoin(
            classes,
            and(
                eq(timetableEntries.classId, classes.id),
                eq(classes.tenantId, tenantId)
            )
        )
        .innerJoin(
            sections,
            and(
                eq(timetableEntries.sectionId, sections.id),
                eq(sections.tenantId, tenantId)
            )
        )
        .innerJoin(
            subjects,
            and(
                eq(timetableEntries.subjectId, subjects.id),
                eq(subjects.tenantId, tenantId)
            )
        )
        .innerJoin(
            employees,
            and(
                eq(timetableEntries.teacherId, employees.id),
                eq(employees.tenantId, tenantId)
            )
        )
        .where(
            and(
                eq(timetableEntries.id, timetableEntryId),
                eq(timetableEntries.tenantId, tenantId)
            )
        )
        .limit(1);

    return record;
}

async function validateReferences(
    tx: Transaction,
    tenantId: string,
    references: TimetableReferenceInput
): Promise<ReferenceError | null> {
    const [session] = await tx
        .select({ id: academicSessions.id })
        .from(academicSessions)
        .where(
            and(
                eq(
                    academicSessions.id,
                    references.academicSessionId
                ),
                eq(academicSessions.tenantId, tenantId)
            )
        )
        .limit(1);

    if (!session) {
        return {
            status: 404,
            message: "Academic session not found",
        };
    }

    const [classRecord] = await tx
        .select({ id: classes.id })
        .from(classes)
        .where(
            and(
                eq(classes.id, references.classId),
                eq(classes.tenantId, tenantId)
            )
        )
        .limit(1);

    if (!classRecord) {
        return {
            status: 404,
            message: "Class not found",
        };
    }

    // Locks the section while timetable writes are validated so two
    // concurrent requests cannot both claim the same slot.
    const [section] = await tx
        .select({
            id: sections.id,
            classId: sections.classId,
            academicSessionId: sections.academicSessionId,
        })
        .from(sections)
        .where(
            and(
                eq(sections.id, references.sectionId),
                eq(sections.tenantId, tenantId)
            )
        )
        .limit(1)
        .for("update");

    if (!section) {
        return {
            status: 404,
            message: "Section not found",
        };
    }

    if (
        section.classId !== references.classId ||
        section.academicSessionId !==
            references.academicSessionId
    ) {
        return {
            status: 400,
            message:
                "Section does not belong to the selected class and academic session",
        };
    }

    const [subject] = await tx
        .select({ id: subjects.id })
        .from(subjects)
        .where(
            and(
                eq(subjects.id, references.subjectId),
                eq(subjects.tenantId, tenantId)
            )
        )
        .limit(1);

    if (!subject) {
        return {
            status: 404,
            message: "Subject not found",
        };
    }

    // Locks the teacher for the same concurrency reason.
    const [teacher] = await tx
        .select({ id: employees.id })
        .from(employees)
        .where(
            and(
                eq(employees.id, references.teacherId),
                eq(employees.tenantId, tenantId)
            )
        )
        .limit(1)
        .for("update");

    if (!teacher) {
        return {
            status: 404,
            message:
                "Teacher not found for this school. Select an employee from this school before saving the timetable entry.",
        };
    }

    return null;
}

async function findSectionOverlap(
    tx: Transaction,
    tenantId: string,
    references: TimetableReferenceInput,
    weekday: string,
    startTime: string,
    endTime: string,
    excludeId?: string
) {
    const conditions = [
        eq(timetableEntries.tenantId, tenantId),
        eq(
            timetableEntries.academicSessionId,
            references.academicSessionId
        ),
        eq(timetableEntries.sectionId, references.sectionId),
        eq(timetableEntries.weekday, weekday),
        lt(timetableEntries.startTime, endTime),
        gt(timetableEntries.endTime, startTime),
    ];

    if (excludeId) {
        conditions.push(ne(timetableEntries.id, excludeId));
    }

    const [conflict] = await tx
        .select({
            id: timetableEntries.id,
            startTime: timetableEntries.startTime,
            endTime: timetableEntries.endTime,
        })
        .from(timetableEntries)
        .where(and(...conditions))
        .limit(1);

    return conflict;
}

async function findTeacherOverlap(
    tx: Transaction,
    tenantId: string,
    references: TimetableReferenceInput,
    weekday: string,
    startTime: string,
    endTime: string,
    excludeId?: string
) {
    const conditions = [
        eq(timetableEntries.tenantId, tenantId),
        eq(
            timetableEntries.academicSessionId,
            references.academicSessionId
        ),
        eq(timetableEntries.teacherId, references.teacherId),
        eq(timetableEntries.weekday, weekday),
        lt(timetableEntries.startTime, endTime),
        gt(timetableEntries.endTime, startTime),
    ];

    if (excludeId) {
        conditions.push(ne(timetableEntries.id, excludeId));
    }

    const [conflict] = await tx
        .select({
            id: timetableEntries.id,
            startTime: timetableEntries.startTime,
            endTime: timetableEntries.endTime,
        })
        .from(timetableEntries)
        .where(and(...conditions))
        .limit(1);

    return conflict;
}

export async function getTimetableOptions(
    req: Request,
    res: Response
) {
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
            teacherRows,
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
            message: "Timetable options fetched successfully",
            data: {
                academicSessions: sessionRows,
                classes: classRows,
                sections: sectionRows,
                subjects: subjectRows,
                teachers: teacherRows,
            },
        });
    } catch (error) {
        console.error("Get timetable options error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch timetable options",
        });
    }
}

export async function getTimetableEntries(
    req: Request,
    res: Response
) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const query = (res.locals.validatedQuery ??
            {}) as TimetableListQuery;
        const conditions = [eq(timetableEntries.tenantId, tenantId)];

        if (query.academicSessionId) {
            conditions.push(
                eq(
                    timetableEntries.academicSessionId,
                    query.academicSessionId
                )
            );
        }

        if (query.classId) {
            conditions.push(eq(timetableEntries.classId, query.classId));
        }

        if (query.sectionId) {
            conditions.push(
                eq(timetableEntries.sectionId, query.sectionId)
            );
        }

        if (query.teacherId) {
            conditions.push(
                eq(timetableEntries.teacherId, query.teacherId)
            );
        }

        if (query.subjectId) {
            conditions.push(
                eq(timetableEntries.subjectId, query.subjectId)
            );
        }

        if (query.weekday) {
            conditions.push(
                eq(timetableEntries.weekday, query.weekday)
            );
        }

        if (query.status) {
            conditions.push(eq(timetableEntries.status, query.status));
        }

        const db = getDatabase();

        const weekdayOrder = sql<number>`case ${timetableEntries.weekday}
            when 'monday' then 1
            when 'tuesday' then 2
            when 'wednesday' then 3
            when 'thursday' then 4
            when 'friday' then 5
            when 'saturday' then 6
            when 'sunday' then 7
            else 8
        end`;

        const rows = await db
            .select(timetableSelection())
            .from(timetableEntries)
            .innerJoin(
                academicSessions,
                and(
                    eq(
                        timetableEntries.academicSessionId,
                        academicSessions.id
                    ),
                    eq(academicSessions.tenantId, tenantId)
                )
            )
            .innerJoin(
                classes,
                and(
                    eq(timetableEntries.classId, classes.id),
                    eq(classes.tenantId, tenantId)
                )
            )
            .innerJoin(
                sections,
                and(
                    eq(timetableEntries.sectionId, sections.id),
                    eq(sections.tenantId, tenantId)
                )
            )
            .innerJoin(
                subjects,
                and(
                    eq(timetableEntries.subjectId, subjects.id),
                    eq(subjects.tenantId, tenantId)
                )
            )
            .innerJoin(
                employees,
                and(
                    eq(timetableEntries.teacherId, employees.id),
                    eq(employees.tenantId, tenantId)
                )
            )
            .where(and(...conditions))
            .orderBy(
                weekdayOrder,
                asc(timetableEntries.startTime),
                asc(timetableEntries.classId),
                asc(timetableEntries.sectionId)
            );

        return res.status(200).json({
            success: true,
            message: "Timetable fetched successfully",
            data: rows,
        });
    } catch (error) {
        console.error("Get timetable error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch timetable",
        });
    }
}

export async function getTimetableEntryById(
    req: Request,
    res: Response
) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();
        const { id: timetableEntryId } = res.locals
            .validatedParams as { id: string };
        const record = await findTimetableEntry(
            db,
            tenantId,
            timetableEntryId
        );

        if (!record) {
            return res.status(404).json({
                success: false,
                message: "Timetable entry not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Timetable entry fetched successfully",
            data: record,
        });
    } catch (error) {
        console.error("Get timetable entry by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch timetable entry",
        });
    }
}

export async function createTimetableEntry(
    req: Request,
    res: Response
) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const data = req.body as CreateTimetableEntryInput;
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const referenceError = await validateReferences(
                tx,
                tenantId,
                data
            );

            if (referenceError) {
                return { error: referenceError };
            }

            const sectionConflict = await findSectionOverlap(
                tx,
                tenantId,
                data,
                data.weekday,
                data.startTime,
                data.endTime
            );

            if (sectionConflict) {
                return {
                    error: {
                        status: 409,
                        message:
                            "This section already has a timetable entry that overlaps the selected time.",
                    },
                } as const;
            }

            const teacherConflict = await findTeacherOverlap(
                tx,
                tenantId,
                data,
                data.weekday,
                data.startTime,
                data.endTime
            );

            if (teacherConflict) {
                return {
                    error: {
                        status: 409,
                        message:
                            "This teacher already has a timetable entry that overlaps the selected time.",
                    },
                } as const;
            }

            const [created] = await tx
                .insert(timetableEntries)
                .values({
                    tenantId,
                    academicSessionId: data.academicSessionId,
                    classId: data.classId,
                    sectionId: data.sectionId,
                    subjectId: data.subjectId,
                    teacherId: data.teacherId,
                    weekday: data.weekday,
                    startTime: data.startTime,
                    endTime: data.endTime,
                    room: data.room ?? null,
                    status: data.status ?? "active",
                })
                .returning({ id: timetableEntries.id });

            return { timetableEntryId: created.id };
        });

        if ("error" in result && result.error) {
            return res.status(result.error.status).json({
                success: false,
                message: result.error.message,
            });
        }

        const created = await findTimetableEntry(
            db,
            tenantId,
            result.timetableEntryId
        );

        if (!created) {
            return res.status(500).json({
                success: false,
                message: "Failed to load the created timetable entry",
            });
        }

        return res.status(201).json({
            success: true,
            message: "Timetable entry created successfully",
            data: created,
        });
    } catch (error) {
        console.error("Create timetable entry error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create timetable entry",
        });
    }
}

export async function updateTimetableEntry(
    req: Request,
    res: Response
) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const data = req.body as UpdateTimetableEntryInput;
        const { id: timetableEntryId } = res.locals
            .validatedParams as { id: string };
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [existing] = await tx
                .select()
                .from(timetableEntries)
                .where(
                    and(
                        eq(timetableEntries.id, timetableEntryId),
                        eq(timetableEntries.tenantId, tenantId)
                    )
                )
                .limit(1)
                .for("update");

            if (!existing) {
                return {
                    error: {
                        status: 404,
                        message: "Timetable entry not found",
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
                teacherId: data.teacherId ?? existing.teacherId,
                weekday: data.weekday ?? existing.weekday,
                startTime: data.startTime ?? existing.startTime,
                endTime: data.endTime ?? existing.endTime,
            };

            if (effective.startTime >= effective.endTime) {
                return {
                    error: {
                        status: 400,
                        message: "End time must be after start time",
                    },
                } as const;
            }

            const referenceError = await validateReferences(
                tx,
                tenantId,
                effective
            );

            if (referenceError) {
                return { error: referenceError };
            }

            const sectionConflict = await findSectionOverlap(
                tx,
                tenantId,
                effective,
                effective.weekday,
                effective.startTime,
                effective.endTime,
                timetableEntryId
            );

            if (sectionConflict) {
                return {
                    error: {
                        status: 409,
                        message:
                            "This section already has a timetable entry that overlaps the selected time.",
                    },
                } as const;
            }

            const teacherConflict = await findTeacherOverlap(
                tx,
                tenantId,
                effective,
                effective.weekday,
                effective.startTime,
                effective.endTime,
                timetableEntryId
            );

            if (teacherConflict) {
                return {
                    error: {
                        status: 409,
                        message:
                            "This teacher already has a timetable entry that overlaps the selected time.",
                    },
                } as const;
            }

            await tx
                .update(timetableEntries)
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
                    ...(data.teacherId !== undefined && {
                        teacherId: data.teacherId,
                    }),
                    ...(data.weekday !== undefined && {
                        weekday: data.weekday,
                    }),
                    ...(data.startTime !== undefined && {
                        startTime: data.startTime,
                    }),
                    ...(data.endTime !== undefined && {
                        endTime: data.endTime,
                    }),
                    ...(data.room !== undefined && {
                        room: data.room,
                    }),
                    ...(data.status !== undefined && {
                        status: data.status,
                    }),
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(timetableEntries.id, timetableEntryId),
                        eq(timetableEntries.tenantId, tenantId)
                    )
                );

            return { timetableEntryId };
        });

        if ("error" in result && result.error) {
            return res.status(result.error.status).json({
                success: false,
                message: result.error.message,
            });
        }

        const updated = await findTimetableEntry(
            db,
            tenantId,
            result.timetableEntryId
        );

        if (!updated) {
            return res.status(500).json({
                success: false,
                message: "Failed to load the updated timetable entry",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Timetable entry updated successfully",
            data: updated,
        });
    } catch (error) {
        console.error("Update timetable entry error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update timetable entry",
        });
    }
}

export async function deleteTimetableEntry(
    req: Request,
    res: Response
) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();
        const { id: timetableEntryId } = res.locals
            .validatedParams as { id: string };

        const [deleted] = await db
            .delete(timetableEntries)
            .where(
                and(
                    eq(timetableEntries.id, timetableEntryId),
                    eq(timetableEntries.tenantId, tenantId)
                )
            )
            .returning({ id: timetableEntries.id });

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Timetable entry not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Timetable entry deleted successfully",
            data: deleted,
        });
    } catch (error) {
        console.error("Delete timetable entry error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete timetable entry",
        });
    }
}
