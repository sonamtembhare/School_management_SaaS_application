import {
    pgTable,
    uuid,
    varchar,
    date,
    text,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { studentEnrollments } from "./student-enrollments.js";
import { users } from "./users.js";

export const studentAttendance = pgTable(
    "student_attendance",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        enrollmentId: uuid("enrollment_id")
            .notNull()
            .references(() => studentEnrollments.id, { onDelete: "cascade" }),

        attendanceDate: date("attendance_date").notNull(),

        status: varchar("status", { length: 20 }).notNull(),

        remarks: text("remarks"),

        markedBy: uuid("marked_by").references(() => users.id),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.enrollmentId, table.attendanceDate),
    ]
);