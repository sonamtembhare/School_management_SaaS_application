import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const subjects = pgTable(
    "subjects",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        name: varchar("name", { length: 150 }).notNull(),

        code: varchar("code", { length: 50 }),

        description: text("description"),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.tenantId, table.name),
    ]
);