import {
    pgTable,
    uuid,
    varchar,
    boolean,
    timestamp,
    primaryKey,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { students } from "./students.js";
import { guardians } from "./guardians.js";

export const studentGuardians = pgTable(
    "student_guardians",
    {
        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        studentId: uuid("student_id")
            .notNull()
            .references(() => students.id, { onDelete: "cascade" }),

        guardianId: uuid("guardian_id")
            .notNull()
            .references(() => guardians.id, { onDelete: "cascade" }),

        relationship: varchar("relationship", { length: 50 }).notNull(),

        isPrimary: boolean("is_primary").notNull().default(false),

        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [
        primaryKey({
            columns: [table.studentId, table.guardianId],
        }),
    ]
);