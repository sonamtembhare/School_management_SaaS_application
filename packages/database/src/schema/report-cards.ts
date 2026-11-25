import {
    pgTable,
    uuid,
    numeric,
    integer,
    varchar,
    text,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { examinations } from "./examinations.js";
import { students } from "./students.js";

export const reportCards = pgTable(
    "report_cards",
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

        totalMarks: integer("total_marks").notNull(),

        obtainedMarks: integer("obtained_marks").notNull(),
        percentage: numeric("percentage", {
            precision: 5,
            scale: 2,
        }).notNull(),

        grade: varchar("grade", { length: 10 }),

        result: varchar("result", { length: 30 }).notNull(),

        remarks: text("remarks"),

        publishedAt: timestamp("published_at"),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.examinationId, table.studentId),
    ]
);