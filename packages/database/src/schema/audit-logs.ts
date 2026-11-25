import {
    pgTable,
    uuid,
    varchar,
    text,
    jsonb,
    timestamp,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const auditLogs = pgTable("audit_logs", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id").references(() => tenants.id, {
        onDelete: "set null",
    }),

    userId: uuid("user_id").references(() => users.id, {
        onDelete: "set null",
    }),

    action: varchar("action", { length: 100 }).notNull(),

    resource: varchar("resource", { length: 100 }).notNull(),

    resourceId: varchar("resource_id", { length: 255 }),

    oldValues: jsonb("old_values"),

    newValues: jsonb("new_values"),

    ipAddress: varchar("ip_address", { length: 50 }),

    userAgent: text("user_agent"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
});