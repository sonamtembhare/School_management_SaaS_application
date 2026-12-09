import {
    pgTable,
    uuid,
    varchar,
    text,
    date,
    timestamp,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { academicSessions } from "./academic-sessions.js";
import { classes } from "./classes.js";
import { sections } from "./sections.js";
import { subjects } from "./subjects.js";
import { employees } from "./employees.js";

export const homework = pgTable("homework", {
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

    sectionId: uuid("section_id")
        .notNull()
        .references(() => sections.id),

    subjectId: uuid("subject_id")
        .notNull()
        .references(() => subjects.id),

    assignedBy: uuid("assigned_by")
        .notNull()
        .references(() => employees.id),

    title: varchar("title", { length: 255 }).notNull(),

    description: text("description"),

    assignedDate: date("assigned_date").notNull(),

    dueDate: date("due_date").notNull(),

    attachmentUrl: text("attachment_url"),

    status: varchar("status", { length: 30 })
        .notNull()
        .default("published"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});