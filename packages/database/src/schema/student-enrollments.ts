import {
    pgTable,
    uuid,
    varchar,
    integer,
    date,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { students } from "./students.js";
import { academicSessions } from "./academic-sessions.js";
import { classes } from "./classes.js";
import { sections } from "./sections.js";

export const studentEnrollments = pgTable(
    "student_enrollments",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        studentId: uuid("student_id")
            .notNull()
            .references(() => students.id, { onDelete: "cascade" }),

        academicSessionId: uuid("academic_session_id")
            .notNull()
            .references(() => academicSessions.id),

        classId: uuid("class_id")
            .notNull()
            .references(() => classes.id),

        sectionId: uuid("section_id")
            .notNull()
            .references(() => sections.id),

        rollNumber: integer("roll_number"),

        enrollmentDate: date("enrollment_date").notNull(),

        status: varchar("status", { length: 30 })
            .notNull()
            .default("active"),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(
            table.tenantId,
            table.studentId,
            table.academicSessionId
        ),
        unique().on(
            table.tenantId,
            table.sectionId,
            table.rollNumber
        ),]
);