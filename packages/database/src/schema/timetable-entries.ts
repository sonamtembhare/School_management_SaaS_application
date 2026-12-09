import {
    pgTable,
    uuid,
    varchar,
    time,
    timestamp,
    index,
    check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { academicSessions } from "./academic-sessions.js";
import { classes } from "./classes.js";
import { sections } from "./sections.js";
import { subjects } from "./subjects.js";
import { employees } from "./employees.js";

export const timetableEntries = pgTable(
    "timetable_entries",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        academicSessionId: uuid("academic_session_id")
            .notNull()
            .references(() => academicSessions.id, {
                onDelete: "cascade",
            }),

        classId: uuid("class_id")
            .notNull()
            .references(() => classes.id, { onDelete: "cascade" }),

        sectionId: uuid("section_id")
            .notNull()
            .references(() => sections.id, { onDelete: "cascade" }),

        subjectId: uuid("subject_id")
            .notNull()
            .references(() => subjects.id, { onDelete: "cascade" }),

        teacherId: uuid("teacher_id")
            .notNull()
            .references(() => employees.id, { onDelete: "cascade" }),

        weekday: varchar("weekday", { length: 9 }).notNull(),

        startTime: time("start_time", { precision: 0 }).notNull(),

        endTime: time("end_time", { precision: 0 }).notNull(),

        room: varchar("room", { length: 100 }),

        status: varchar("status", { length: 30 })
            .notNull()
            .default("active"),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        index("timetable_entries_section_slot_idx").on(
            table.tenantId,
            table.academicSessionId,
            table.sectionId,
            table.weekday,
            table.startTime
        ),
        index("timetable_entries_teacher_slot_idx").on(
            table.tenantId,
            table.academicSessionId,
            table.teacherId,
            table.weekday,
            table.startTime
        ),
        index("timetable_entries_tenant_session_class_idx").on(
            table.tenantId,
            table.academicSessionId,
            table.classId
        ),
        check(
            "timetable_entries_weekday_check",
            sql`${table.weekday} in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')`
        ),
        check(
            "timetable_entries_time_order_check",
            sql`${table.startTime} < ${table.endTime}`
        ),
        check(
            "timetable_entries_status_check",
            sql`${table.status} in ('active', 'inactive')`
        ),
    ]
);
