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

export const examinations = pgTable("examinations", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id")
        .notNull()
        .references(() => tenants.id, { onDelete: "cascade" }),

    academicSessionId: uuid("academic_session_id")
        .notNull()
        .references(() => academicSessions.id),

    name: varchar("name", { length: 150 }).notNull(),

    description: text("description"),

    startDate: date("start_date").notNull(),

    endDate: date("end_date").notNull(),

    status: varchar("status", { length: 30 })
        .notNull()
        .default("upcoming"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});