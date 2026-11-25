import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
    boolean,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const roles = pgTable("roles", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id").references(() => tenants.id),

    name: varchar("name", { length: 100 }).notNull(),

    description: text("description"),

    isSystemRole: boolean("is_system_role").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
},
    (table) => [
        unique().on(table.tenantId, table.name),
    ]);