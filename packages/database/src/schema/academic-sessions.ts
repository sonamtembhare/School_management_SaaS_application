import {
    pgTable,
    uuid,
    varchar,
    date,
    boolean,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const academicSessions = pgTable(
    "academic_sessions",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        name: varchar("name", { length: 100 }).notNull(),

        startDate: date("start_date").notNull(),

        endDate: date("end_date").notNull(),

        isCurrent: boolean("is_current").notNull().default(false),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.tenantId, table.name),
    ]
);