import {
    pgTable,
    uuid,
    varchar,
    integer,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { classes } from "./classes.js";
import { academicSessions } from "./academic-sessions.js";

export const sections = pgTable(
    "sections",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        classId: uuid("class_id")
            .notNull()
            .references(() => classes.id, { onDelete: "cascade" }),

        academicSessionId: uuid("academic_session_id")
            .notNull()
            .references(() => academicSessions.id, { onDelete: "cascade" }),

        name: varchar("name", { length: 50 }).notNull(),

        capacity: integer("capacity").notNull().default(40),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(
            table.tenantId,
            table.classId,
            table.academicSessionId,
            table.name
        ),]
);