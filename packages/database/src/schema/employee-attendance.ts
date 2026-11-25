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
import { employees } from "./employees.js";
import { users } from "./users.js";

export const employeeAttendance = pgTable(
    "employee_attendance",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        employeeId: uuid("employee_id")
            .notNull()
            .references(() => employees.id, { onDelete: "cascade" }),

        attendanceDate: date("attendance_date").notNull(),

        status: varchar("status", { length: 20 }).notNull(),

        checkIn: timestamp("check_in"),

        checkOut: timestamp("check_out"),

        remarks: text("remarks"),

        markedBy: uuid("marked_by").references(() => users.id),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.employeeId, table.attendanceDate),
    ]
);
