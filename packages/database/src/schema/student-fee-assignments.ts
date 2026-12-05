
import {
    pgTable,
    uuid,
    numeric,
    date,
    varchar,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";

import { tenants } from "./tenants.js";
import { students } from "./students.js";
import { feeStructures } from "./fee-structures.js";

export const studentFeeAssignments = pgTable(
    "student_fee_assignments",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        studentId: uuid("student_id")
            .notNull()
            .references(() => students.id, { onDelete: "cascade" }),

        feeStructureId: uuid("fee_structure_id")
            .notNull()
            .references(() => feeStructures.id),

        amount: numeric("amount", {
            precision: 10,
            scale: 2,
        }).notNull(),

        dueDate: date("due_date"),

        status: varchar("status", { length: 30 })
            .notNull()
            .default("pending"),

        assignedAt: timestamp("assigned_at")
            .defaultNow()
            .notNull(),

        createdAt: timestamp("created_at")
            .defaultNow()
            .notNull(),

        updatedAt: timestamp("updated_at")
            .defaultNow()
            .notNull(),
    },
    (table) => [
        unique().on(
            table.tenantId,
            table.studentId,
            table.feeStructureId
        ),
    ]
);
