import {
    pgTable,
    uuid,
    varchar,
    text,
    numeric,
    date,
    timestamp,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { academicSessions } from "./academic-sessions.js";
import { classes } from "./classes.js";

export const feeStructures = pgTable("fee_structures", {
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

    feeName: varchar("fee_name", { length: 150 }).notNull(),

    description: text("description"),
    amount: numeric("amount", {
        precision: 10,
        scale: 2,
    }).notNull(),

    dueDate: date("due_date"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});