import {
    and,
    asc,
    desc,
    eq,
    gt,
    gte,
    isNotNull,
    isNull,
    lte,
    max,
    or,
    sql,
} from "drizzle-orm";

import {
    academicSessions,
    announcements,
    classes,
    employees,
    examinations,
    feePayments,
    feeStructures,
    homework,
    sections,
    studentAttendance,
    studentEnrollments,
    studentFeeAssignments,
    students,
    subjects,
    users,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

type Database = ReturnType<typeof getDatabase>;

export type DashboardData = {
    generatedAt: string;
    academicSession: {
        id: string;
        name: string;
        startDate: string;
        endDate: string;
    } | null;

    overview: {
        students: {
            total: number;
            active: number;
            newThisMonth: number;
        };
        teachers: {
            total: number;
            active: number;
            newThisMonth: number;
        };
        classes: {
            total: number;
            sections: number;
        };
        attendance: {
            date: string | null;
            isToday: boolean;
            total: number;
            present: number;
            absent: number;
            late: number;
            rate: number;
        };
        fees: {
            totalAssigned: number;
            totalCollected: number;
            outstanding: number;
            collectionRate: number;
        };
        exams: {
            total: number;
            upcoming: number;
            ongoing: number;
            completed: number;
            nextExamDate: string | null;
        };
    };

    attendance: {
        date: string | null;
        isToday: boolean;
        total: number;
        present: number;
        absent: number;
        late: number;
        other: number;
        rate: number;
        byClass: Array<{
            classId: string;
            className: string;
            total: number;
            present: number;
            absent: number;
            late: number;
            rate: number;
        }>;
        trend: Array<{
            date: string;
            present: number;
            absent: number;
            late: number;
            total: number;
            rate: number;
        }>;
    };

    fees: {
        totalAssigned: number;
        totalCollected: number;
        outstanding: number;
        collectionRate: number;
        thisMonthCollected: number;
        statusCounts: {
            paid: number;
            partial: number;
            pending: number;
            other: number;
            total: number;
        };
        trend: Array<{
            month: string;
            collected: number;
            payments: number;
        }>;
        recentPayments: Array<{
            id: string;
            studentName: string;
            feeName: string;
            amount: number;
            paymentDate: string;
            paymentMethod: string;
            status: string;
        }>;
    };

    upcomingExams: Array<{
        id: string;
        name: string;
        className: string;
        subjectName: string;
        examDate: string;
        status: string;
        maxMarks: number;
        daysUntil: number;
    }>;

    upcomingHomework: Array<{
        id: string;
        title: string;
        className: string;
        sectionName: string;
        subjectName: string;
        assignedDate: string;
        dueDate: string;
        status: string;
        daysUntil: number;
    }>;

    announcements: Array<{
        id: string;
        title: string;
        content: string;
        targetAudience: string;
        publishedAt: string | null;
        authorName: string;
    }>;

    recentActivity: Array<{
        id: string;
        type: "student" | "fee" | "exam" | "homework";
        title: string;
        description: string;
        occurredAt: string;
    }>;

    classStrength: Array<{
        classId: string;
        className: string;
        students: number;
        capacity: number;
        fillRate: number;
    }>;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function padNumber(value: number): string {
    return String(value).padStart(2, "0");
}

function toLocalDateString(date: Date): string {
    return [
        date.getFullYear(),
        padNumber(date.getMonth() + 1),
        padNumber(date.getDate()),
    ].join("-");
}

function addDays(dateString: string, days: number): string {
    const date = new Date(`${dateString}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
    const fromTime = new Date(`${from}T00:00:00.000Z`).getTime();
    const toTime = new Date(`${to}T00:00:00.000Z`).getTime();

    return Math.round((toTime - fromTime) / DAY_IN_MS);
}

function monthKey(date: Date): string {
    return `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}`;
}

function getRecentMonthKeys(count: number): string[] {
    const now = new Date();
    const keys: string[] = [];

    for (let index = count - 1; index >= 0; index -= 1) {
        keys.push(
            monthKey(
                new Date(now.getFullYear(), now.getMonth() - index, 1)
            )
        );
    }

    return keys;
}

function getMonthStart(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

function getMonthStartDateString(date: Date): string {
    return `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-01`;
}

function toNumber(value: unknown): number {
    const numberValue = Number(value ?? 0);

    return Number.isFinite(numberValue) ? numberValue : 0;
}

function roundToTwo(value: number): number {
    return Math.round(value * 100) / 100;
}

function percentage(value: number, total: number): number {
    if (total <= 0) {
        return 0;
    }

    return roundToTwo((value / total) * 100);
}

function formatAmountForActivity(amount: number): string {
    return `₹${amount.toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

function studentName(
    row: { firstName: string; lastName: string | null }
): string {
    return [row.firstName, row.lastName].filter(Boolean).join(" ");
}

async function getAcademicSession(
    db: Database,
    tenantId: string
): Promise<DashboardData["academicSession"]> {
    const [currentSession] = await db
        .select({
            id: academicSessions.id,
            name: academicSessions.name,
            startDate: academicSessions.startDate,
            endDate: academicSessions.endDate,
        })
        .from(academicSessions)
        .where(
            and(
                eq(academicSessions.tenantId, tenantId),
                eq(academicSessions.isCurrent, true)
            )
        )
        .orderBy(desc(academicSessions.startDate))
        .limit(1);

    if (currentSession) {
        return currentSession;
    }

    const [latestSession] = await db
        .select({
            id: academicSessions.id,
            name: academicSessions.name,
            startDate: academicSessions.startDate,
            endDate: academicSessions.endDate,
        })
        .from(academicSessions)
        .where(eq(academicSessions.tenantId, tenantId))
        .orderBy(desc(academicSessions.startDate))
        .limit(1);

    return latestSession ?? null;
}

async function getStudentOverview(
    db: Database,
    tenantId: string,
    monthStart: Date
) {
    const [row] = await db
        .select({
            total: sql<number>`count(*)::int`,
            active: sql<number>`count(*) filter (where ${students.isActive})::int`,
            newThisMonth: sql<number>`count(*) filter (where ${students.createdAt} >= ${monthStart})::int`,
        })
        .from(students)
        .where(eq(students.tenantId, tenantId));

    return {
        total: toNumber(row?.total),
        active: toNumber(row?.active),
        newThisMonth: toNumber(row?.newThisMonth),
    };
}

async function getTeacherOverview(
    db: Database,
    tenantId: string,
    monthStart: Date
) {
    const [row] = await db
        .select({
            total: sql<number>`count(*)::int`,
            active: sql<number>`count(*) filter (where ${employees.isActive})::int`,
            newThisMonth: sql<number>`count(*) filter (where ${employees.createdAt} >= ${monthStart})::int`,
        })
        .from(employees)
        .where(eq(employees.tenantId, tenantId));

    return {
        total: toNumber(row?.total),
        active: toNumber(row?.active),
        newThisMonth: toNumber(row?.newThisMonth),
    };
}

async function getClassOverview(db: Database, tenantId: string) {
    const [[classRow], [sectionRow]] = await Promise.all([
        db
            .select({
                total: sql<number>`count(*)::int`,
            })
            .from(classes)
            .where(eq(classes.tenantId, tenantId)),
        db
            .select({
                total: sql<number>`count(*)::int`,
            })
            .from(sections)
            .where(eq(sections.tenantId, tenantId)),
    ]);

    return {
        total: toNumber(classRow?.total),
        sections: toNumber(sectionRow?.total),
    };
}

async function getLatestAttendanceDate(
    db: Database,
    tenantId: string
): Promise<string | null> {
    const [row] = await db
        .select({
            date: max(studentAttendance.attendanceDate),
        })
        .from(studentAttendance)
        .where(eq(studentAttendance.tenantId, tenantId));

    return row?.date ?? null;
}

async function getAttendanceSection(
    db: Database,
    tenantId: string,
    today: string,
    latestDate: string | null
) {
    const trendEndDate = latestDate ?? today;
    const trendStartDate = addDays(trendEndDate, -6);
    const isToday = latestDate === today && latestDate !== null;

    if (!latestDate) {
        return {
            date: null,
            isToday: false,
            total: 0,
            present: 0,
            absent: 0,
            late: 0,
            other: 0,
            rate: 0,
            byClass: [],
            trend: Array.from({ length: 7 }, (_, index) => ({
                date: addDays(trendStartDate, index),
                present: 0,
                absent: 0,
                late: 0,
                total: 0,
                rate: 0,
            })),
        };
    }

    const [[summaryRow], byClassRows, trendRows] = await Promise.all([
        db
            .select({
                total: sql<number>`count(*)::int`,
                present: sql<number>`count(*) filter (where upper(${studentAttendance.status}) = 'PRESENT')::int`,
                absent: sql<number>`count(*) filter (where upper(${studentAttendance.status}) = 'ABSENT')::int`,
                late: sql<number>`count(*) filter (where upper(${studentAttendance.status}) = 'LATE')::int`,
            })
            .from(studentAttendance)
            .where(
                and(
                    eq(studentAttendance.tenantId, tenantId),
                    eq(studentAttendance.attendanceDate, latestDate)
                )
            ),
        db
            .select({
                classId: classes.id,
                className: classes.name,
                total: sql<number>`count(*)::int`,
                present: sql<number>`count(*) filter (where upper(${studentAttendance.status}) = 'PRESENT')::int`,
                absent: sql<number>`count(*) filter (where upper(${studentAttendance.status}) = 'ABSENT')::int`,
                late: sql<number>`count(*) filter (where upper(${studentAttendance.status}) = 'LATE')::int`,
            })
            .from(studentAttendance)
            .innerJoin(
                studentEnrollments,
                and(
                    eq(
                        studentAttendance.enrollmentId,
                        studentEnrollments.id
                    ),
                    eq(studentEnrollments.tenantId, tenantId)
                )
            )
            .innerJoin(
                classes,
                and(
                    eq(studentEnrollments.classId, classes.id),
                    eq(classes.tenantId, tenantId)
                )
            )
            .where(
                and(
                    eq(studentAttendance.tenantId, tenantId),
                    eq(studentAttendance.attendanceDate, latestDate)
                )
            )
            .groupBy(classes.id, classes.name, classes.numericValue)
            .orderBy(asc(classes.numericValue), asc(classes.name)),
        db
            .select({
                date: studentAttendance.attendanceDate,
                total: sql<number>`count(*)::int`,
                present: sql<number>`count(*) filter (where upper(${studentAttendance.status}) = 'PRESENT')::int`,
                absent: sql<number>`count(*) filter (where upper(${studentAttendance.status}) = 'ABSENT')::int`,
                late: sql<number>`count(*) filter (where upper(${studentAttendance.status}) = 'LATE')::int`,
            })
            .from(studentAttendance)
            .where(
                and(
                    eq(studentAttendance.tenantId, tenantId),
                    gte(
                        studentAttendance.attendanceDate,
                        trendStartDate
                    ),
                    lte(studentAttendance.attendanceDate, trendEndDate)
                )
            )
            .groupBy(studentAttendance.attendanceDate)
            .orderBy(asc(studentAttendance.attendanceDate)),
    ]);

    const total = toNumber(summaryRow?.total);
    const present = toNumber(summaryRow?.present);
    const absent = toNumber(summaryRow?.absent);
    const late = toNumber(summaryRow?.late);
    const rate = percentage(present + late, total);

    const byClass = byClassRows.map((row) => ({
        classId: row.classId,
        className: row.className,
        total: toNumber(row.total),
        present: toNumber(row.present),
        absent: toNumber(row.absent),
        late: toNumber(row.late),
        rate: percentage(
            toNumber(row.present) + toNumber(row.late),
            toNumber(row.total)
        ),
    }));

    const trendByDate = new Map(
        trendRows.map((row) => [row.date, row])
    );

    const trend = Array.from({ length: 7 }, (_, index) => {
        const date = addDays(trendStartDate, index);
        const row = trendByDate.get(date);
        const dayTotal = toNumber(row?.total);
        const dayPresent = toNumber(row?.present);
        const dayAbsent = toNumber(row?.absent);
        const dayLate = toNumber(row?.late);

        return {
            date,
            present: dayPresent,
            absent: dayAbsent,
            late: dayLate,
            total: dayTotal,
            rate: percentage(dayPresent + dayLate, dayTotal),
        };
    });

    return {
        date: latestDate,
        isToday,
        total,
        present,
        absent,
        late,
        other: Math.max(total - present - absent - late, 0),
        rate,
        byClass,
        trend,
    };
}

async function getFeeSection(db: Database, tenantId: string) {
    const monthStartDate = getMonthStartDateString(new Date());
    const monthKeys = getRecentMonthKeys(6);
    const firstTrendMonth = `${monthKeys[0]}-01`;

    const [
        [assignmentRow],
        [paymentRow],
        [statusRow],
        trendRows,
        recentPaymentRows,
    ] = await Promise.all([
        db
            .select({
                totalAssigned: sql<string>`coalesce(sum(${studentFeeAssignments.amount}), 0)`,
            })
            .from(studentFeeAssignments)
            .where(eq(studentFeeAssignments.tenantId, tenantId)),
        db
            .select({
                totalCollected: sql<string>`coalesce(sum(${feePayments.amount}) filter (where lower(${feePayments.status}) = 'completed'), 0)`,
                thisMonthCollected: sql<string>`coalesce(sum(${feePayments.amount}) filter (where lower(${feePayments.status}) = 'completed' and ${feePayments.paymentDate} >= ${monthStartDate}), 0)`,
            })
            .from(feePayments)
            .where(eq(feePayments.tenantId, tenantId)),
        db
            .select({
                total: sql<number>`count(*)::int`,
                paid: sql<number>`count(*) filter (where lower(${studentFeeAssignments.status}) = 'paid')::int`,
                partial: sql<number>`count(*) filter (where lower(${studentFeeAssignments.status}) = 'partial')::int`,
                pending: sql<number>`count(*) filter (where lower(${studentFeeAssignments.status}) = 'pending')::int`,
            })
            .from(studentFeeAssignments)
            .where(eq(studentFeeAssignments.tenantId, tenantId)),
        db
            .select({
                month: sql<string>`to_char(${feePayments.paymentDate}, 'YYYY-MM')`,
                collected: sql<string>`coalesce(sum(${feePayments.amount}), 0)`,
                payments: sql<number>`count(*)::int`,
            })
            .from(feePayments)
            .where(
                and(
                    eq(feePayments.tenantId, tenantId),
                    sql`lower(${feePayments.status}) = 'completed'`,
                    gte(feePayments.paymentDate, firstTrendMonth)
                )
            )
            .groupBy(
                sql`to_char(${feePayments.paymentDate}, 'YYYY-MM')`
            )
            .orderBy(
                asc(
                    sql`to_char(${feePayments.paymentDate}, 'YYYY-MM')`
                )
            ),
        db
            .select({
                id: feePayments.id,
                studentFirstName: students.firstName,
                studentLastName: students.lastName,
                feeName: feeStructures.feeName,
                amount: feePayments.amount,
                paymentDate: feePayments.paymentDate,
                paymentMethod: feePayments.paymentMethod,
                status: feePayments.status,
            })
            .from(feePayments)
            .innerJoin(
                students,
                and(
                    eq(feePayments.studentId, students.id),
                    eq(students.tenantId, tenantId)
                )
            )
            .innerJoin(
                feeStructures,
                and(
                    eq(feePayments.feeStructureId, feeStructures.id),
                    eq(feeStructures.tenantId, tenantId)
                )
            )
            .where(eq(feePayments.tenantId, tenantId))
            .orderBy(
                desc(feePayments.paymentDate),
                desc(feePayments.createdAt)
            )
            .limit(5),
    ]);

    const totalAssigned = roundToTwo(
        toNumber(assignmentRow?.totalAssigned)
    );
    const totalCollected = roundToTwo(
        toNumber(paymentRow?.totalCollected)
    );
    const outstanding = roundToTwo(
        Math.max(totalAssigned - totalCollected, 0)
    );
    const collectionRate =
        totalAssigned > 0
            ? roundToTwo(
                  Math.min((totalCollected / totalAssigned) * 100, 100)
              )
            : 0;

    const totalStatuses = toNumber(statusRow?.total);
    const paid = toNumber(statusRow?.paid);
    const partial = toNumber(statusRow?.partial);
    const pending = toNumber(statusRow?.pending);

    const trendByMonth = new Map(
        trendRows.map((row) => [row.month, row])
    );

    const trend = monthKeys.map((month) => {
        const row = trendByMonth.get(month);

        return {
            month,
            collected: roundToTwo(toNumber(row?.collected)),
            payments: toNumber(row?.payments),
        };
    });

    return {
        totalAssigned,
        totalCollected,
        outstanding,
        collectionRate,
        thisMonthCollected: roundToTwo(
            toNumber(paymentRow?.thisMonthCollected)
        ),
        statusCounts: {
            paid,
            partial,
            pending,
            other: Math.max(totalStatuses - paid - partial - pending, 0),
            total: totalStatuses,
        },
        trend,
        recentPayments: recentPaymentRows.map((row) => ({
            id: row.id,
            studentName: studentName({
                firstName: row.studentFirstName,
                lastName: row.studentLastName,
            }),
            feeName: row.feeName,
            amount: roundToTwo(toNumber(row.amount)),
            paymentDate: row.paymentDate,
            paymentMethod: row.paymentMethod,
            status: row.status,
        })),
    };
}

async function getExamOverview(
    db: Database,
    tenantId: string,
    today: string
) {
    const [row] = await db
        .select({
            total: sql<number>`count(*)::int`,
            upcoming: sql<number>`count(*) filter (where lower(${examinations.status}) = 'upcoming')::int`,
            ongoing: sql<number>`count(*) filter (where lower(${examinations.status}) = 'ongoing')::int`,
            completed: sql<number>`count(*) filter (where lower(${examinations.status}) = 'completed')::int`,
            nextExamDate: sql<
                string | null
            >`min(${examinations.startDate}) filter (where ${examinations.startDate} >= ${today} and lower(${examinations.status}) in ('upcoming', 'ongoing'))`,
        })
        .from(examinations)
        .where(eq(examinations.tenantId, tenantId));

    return {
        total: toNumber(row?.total),
        upcoming: toNumber(row?.upcoming),
        ongoing: toNumber(row?.ongoing),
        completed: toNumber(row?.completed),
        nextExamDate: row?.nextExamDate ?? null,
    };
}

async function getUpcomingExams(
    db: Database,
    tenantId: string,
    today: string
) {
    const rows = await db
        .select({
            id: examinations.id,
            name: examinations.name,
            className: classes.name,
            subjectName: subjects.name,
            examDate: examinations.startDate,
            status: examinations.status,
            maxMarks: examinations.maxMarks,
        })
        .from(examinations)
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
                eq(examinations.tenantId, tenantId),
                gte(examinations.startDate, today),
                sql`lower(${examinations.status}) in ('upcoming', 'ongoing')`
            )
        )
        .orderBy(asc(examinations.startDate), asc(examinations.name))
        .limit(5);

    return rows.map((row) => ({
        id: row.id,
        name: row.name,
        className: row.className,
        subjectName: row.subjectName,
        examDate: row.examDate,
        status: row.status,
        maxMarks: roundToTwo(toNumber(row.maxMarks)),
        daysUntil: daysBetween(today, row.examDate),
    }));
}

async function getUpcomingHomework(
    db: Database,
    tenantId: string,
    today: string
) {
    const rows = await db
        .select({
            id: homework.id,
            title: homework.title,
            className: classes.name,
            sectionName: sections.name,
            subjectName: subjects.name,
            assignedDate: homework.assignedDate,
            dueDate: homework.dueDate,
            status: homework.status,
        })
        .from(homework)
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
        .where(
            and(
                eq(homework.tenantId, tenantId),
                gte(homework.dueDate, today),
                sql`lower(${homework.status}) = 'published'`
            )
        )
        .orderBy(asc(homework.dueDate), desc(homework.createdAt))
        .limit(5);

    return rows.map((row) => ({
        id: row.id,
        title: row.title,
        className: row.className,
        sectionName: row.sectionName,
        subjectName: row.subjectName,
        assignedDate: row.assignedDate,
        dueDate: row.dueDate,
        status: row.status,
        daysUntil: daysBetween(today, row.dueDate),
    }));
}

async function getAnnouncements(
    db: Database,
    tenantId: string,
    now: Date
) {
    const rows = await db
        .select({
            id: announcements.id,
            title: announcements.title,
            content: announcements.content,
            targetAudience: announcements.targetAudience,
            publishedAt: announcements.publishedAt,
            authorFirstName: users.name,
        })
        .from(announcements)
        .innerJoin(
            users,
            and(
                eq(announcements.publishedBy, users.id),
                eq(users.tenantId, tenantId)
            )
        )
        .where(
            and(
                eq(announcements.tenantId, tenantId),
                isNotNull(announcements.publishedAt),
                lte(announcements.publishedAt, now),
                or(
                    isNull(announcements.expiresAt),
                    gt(announcements.expiresAt, now)
                )
            )
        )
        .orderBy(desc(announcements.publishedAt))
        .limit(5);

    return rows.map((row) => ({
        id: row.id,
        title: row.title,
        content: row.content,
        targetAudience: row.targetAudience,
        publishedAt: row.publishedAt?.toISOString() ?? null,
        authorName: row.authorFirstName,
    }));
}

async function getRecentActivity(db: Database, tenantId: string) {
    const [studentRows, feeRows, examRows, homeworkRows] =
        await Promise.all([
            db
                .select({
                    id: students.id,
                    firstName: students.firstName,
                    lastName: students.lastName,
                    admissionNumber: students.admissionNumber,
                    occurredAt: students.createdAt,
                })
                .from(students)
                .where(eq(students.tenantId, tenantId))
                .orderBy(desc(students.createdAt))
                .limit(5),
            db
                .select({
                    id: feePayments.id,
                    amount: feePayments.amount,
                    occurredAt: feePayments.createdAt,
                    studentFirstName: students.firstName,
                    studentLastName: students.lastName,
                    feeName: feeStructures.feeName,
                })
                .from(feePayments)
                .innerJoin(
                    students,
                    and(
                        eq(feePayments.studentId, students.id),
                        eq(students.tenantId, tenantId)
                    )
                )
                .innerJoin(
                    feeStructures,
                    and(
                        eq(feePayments.feeStructureId, feeStructures.id),
                        eq(feeStructures.tenantId, tenantId)
                    )
                )
                .where(
                    and(
                        eq(feePayments.tenantId, tenantId),
                        sql`lower(${feePayments.status}) = 'completed'`
                    )
                )
                .orderBy(desc(feePayments.createdAt))
                .limit(5),
            db
                .select({
                    id: examinations.id,
                    name: examinations.name,
                    examDate: examinations.startDate,
                    occurredAt: examinations.createdAt,
                    className: classes.name,
                    subjectName: subjects.name,
                })
                .from(examinations)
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
                .where(eq(examinations.tenantId, tenantId))
                .orderBy(desc(examinations.createdAt))
                .limit(5),
            db
                .select({
                    id: homework.id,
                    title: homework.title,
                    dueDate: homework.dueDate,
                    occurredAt: homework.createdAt,
                    className: classes.name,
                    subjectName: subjects.name,
                })
                .from(homework)
                .innerJoin(
                    classes,
                    and(
                        eq(homework.classId, classes.id),
                        eq(classes.tenantId, tenantId)
                    )
                )
                .innerJoin(
                    subjects,
                    and(
                        eq(homework.subjectId, subjects.id),
                        eq(subjects.tenantId, tenantId)
                    )
                )
                .where(eq(homework.tenantId, tenantId))
                .orderBy(desc(homework.createdAt))
                .limit(5),
        ]);

    const activities = [
        ...studentRows.map((row) => ({
            id: row.id,
            type: "student" as const,
            title: "New student admitted",
            description: `${studentName(row)} · ${row.admissionNumber}`,
            occurredAt: row.occurredAt.toISOString(),
        })),
        ...feeRows.map((row) => ({
            id: row.id,
            type: "fee" as const,
            title: "Fee payment received",
            description: `${formatAmountForActivity(
                toNumber(row.amount)
            )} from ${studentName({
                firstName: row.studentFirstName,
                lastName: row.studentLastName,
            })} for ${row.feeName}`,
            occurredAt: row.occurredAt.toISOString(),
        })),
        ...examRows.map((row) => ({
            id: row.id,
            type: "exam" as const,
            title: "Exam scheduled",
            description: `${row.name} · ${row.className} · ${row.subjectName} · ${row.examDate}`,
            occurredAt: row.occurredAt.toISOString(),
        })),
        ...homeworkRows.map((row) => ({
            id: row.id,
            type: "homework" as const,
            title: "Homework assigned",
            description: `${row.title} · ${row.className} · ${row.subjectName} · due ${row.dueDate}`,
            occurredAt: row.occurredAt.toISOString(),
        })),
    ];

    return activities
        .sort(
            (first, second) =>
                new Date(second.occurredAt).getTime() -
                new Date(first.occurredAt).getTime()
        )
        .slice(0, 8);
}

async function getClassStrength(
    db: Database,
    tenantId: string,
    sessionId: string | null
) {
    const classRows = await db
        .select({
            id: classes.id,
            name: classes.name,
        })
        .from(classes)
        .where(eq(classes.tenantId, tenantId))
        .orderBy(asc(classes.numericValue), asc(classes.name));

    if (!sessionId) {
        return classRows.map((row) => ({
            classId: row.id,
            className: row.name,
            students: 0,
            capacity: 0,
            fillRate: 0,
        }));
    }

    const [capacityRows, enrollmentRows] = await Promise.all([
        db
            .select({
                classId: sections.classId,
                capacity: sql<number>`coalesce(sum(${sections.capacity}), 0)::int`,
            })
            .from(sections)
            .where(
                and(
                    eq(sections.tenantId, tenantId),
                    eq(sections.academicSessionId, sessionId)
                )
            )
            .groupBy(sections.classId),
        db
            .select({
                classId: studentEnrollments.classId,
                students: sql<number>`count(*)::int`,
            })
            .from(studentEnrollments)
            .where(
                and(
                    eq(studentEnrollments.tenantId, tenantId),
                    eq(
                        studentEnrollments.academicSessionId,
                        sessionId
                    ),
                    sql`lower(${studentEnrollments.status}) = 'active'`
                )
            )
            .groupBy(studentEnrollments.classId),
    ]);

    const capacityByClass = new Map(
        capacityRows.map((row) => [
            row.classId,
            toNumber(row.capacity),
        ])
    );
    const studentsByClass = new Map(
        enrollmentRows.map((row) => [
            row.classId,
            toNumber(row.students),
        ])
    );

    return classRows.map((row) => {
        const studentCount = studentsByClass.get(row.id) ?? 0;
        const capacity = capacityByClass.get(row.id) ?? 0;

        return {
            classId: row.id,
            className: row.name,
            students: studentCount,
            capacity,
            fillRate:
                capacity > 0
                    ? roundToTwo((studentCount / capacity) * 100)
                    : 0,
        };
    });
}

export async function getDashboardData(
    tenantId: string
): Promise<DashboardData> {
    const db = getDatabase();
    const now = new Date();
    const today = toLocalDateString(now);
    const monthStart = getMonthStart(now);

    const [
        academicSession,
        latestAttendanceDate,
        studentOverview,
        teacherOverview,
        classOverview,
        feeSection,
        examOverview,
        upcomingExams,
        upcomingHomework,
        announcementRows,
        recentActivity,
    ] = await Promise.all([
        getAcademicSession(db, tenantId),
        getLatestAttendanceDate(db, tenantId),
        getStudentOverview(db, tenantId, monthStart),
        getTeacherOverview(db, tenantId, monthStart),
        getClassOverview(db, tenantId),
        getFeeSection(db, tenantId),
        getExamOverview(db, tenantId, today),
        getUpcomingExams(db, tenantId, today),
        getUpcomingHomework(db, tenantId, today),
        getAnnouncements(db, tenantId, now),
        getRecentActivity(db, tenantId),
    ]);

    const [attendanceSection, classStrength] = await Promise.all([
        getAttendanceSection(
            db,
            tenantId,
            today,
            latestAttendanceDate
        ),
        getClassStrength(db, tenantId, academicSession?.id ?? null),
    ]);

    return {
        generatedAt: now.toISOString(),
        academicSession,
        overview: {
            students: studentOverview,
            teachers: teacherOverview,
            classes: classOverview,
            attendance: {
                date: attendanceSection.date,
                isToday: attendanceSection.isToday,
                total: attendanceSection.total,
                present: attendanceSection.present,
                absent: attendanceSection.absent,
                late: attendanceSection.late,
                rate: attendanceSection.rate,
            },
            fees: {
                totalAssigned: feeSection.totalAssigned,
                totalCollected: feeSection.totalCollected,
                outstanding: feeSection.outstanding,
                collectionRate: feeSection.collectionRate,
            },
            exams: examOverview,
        },
        attendance: attendanceSection,
        fees: feeSection,
        upcomingExams,
        upcomingHomework,
        announcements: announcementRows,
        recentActivity,
        classStrength,
    };
}
