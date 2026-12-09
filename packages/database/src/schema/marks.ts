import {
    pgTable,
    uuid,
    numeric,
    text,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { examinations } from "./examinations.js";
import { students } from "./students.js";
import { subjects } from "./subjects.js";

export const marks = pgTable(
    "marks",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        examinationId: uuid("examination_id")
            .notNull()
            .references(() => examinations.id, { onDelete: "cascade" }),

        studentId: uuid("student_id")
            .notNull()
            .references(() => students.id, { onDelete: "cascade" }),

        subjectId: uuid("subject_id")
            .notNull()
            .references(() => subjects.id),

        maxMarks: numeric("max_marks", {
            precision: 6,
            scale: 2,
        }).notNull(),
        obtainedMarks: numeric("obtained_marks", {
            precision: 6,
            scale: 2,
        }).notNull(),

        remarks: text("remarks"),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(
            table.examinationId,
            table.studentId,
            table.subjectId
        ),
        unique().on(
            table.tenantId,
            table.examinationId,
            table.studentId
        ),
    ]
);