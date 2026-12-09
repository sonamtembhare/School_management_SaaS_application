import {
    pgTable,
    uuid,
    varchar,
    text,
    date,
    numeric,
    timestamp,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { academicSessions } from "./academic-sessions.js";
import { classes } from "./classes.js";
import { subjects } from "./subjects.js";

export const examinations = pgTable("examinations", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id")
        .notNull()
        .references(() => tenants.id, { onDelete: "cascade" }),

    academicSessionId: uuid("academic_session_id")
        .notNull()
        .references(() => academicSessions.id),

    classId: uuid("class_id")
        .notNull()
        .references(() => classes.id),

    subjectId: uuid("subject_id")
        .notNull()
        .references(() => subjects.id),

    name: varchar("name", { length: 150 }).notNull(),

    description: text("description"),

    startDate: date("start_date").notNull(),

    endDate: date("end_date").notNull(),

    maxMarks: numeric("max_marks", {
        precision: 6,
        scale: 2,
    }).notNull(),

    passingMarks: numeric("passing_marks", {
        precision: 6,
        scale: 2,
    }).notNull(),

    status: varchar("status", { length: 30 })
        .notNull()
        .default("upcoming"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});