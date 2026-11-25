import {
    pgTable,
    uuid,
    timestamp,
    primaryKey,
} from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { roles } from "./roles.js";
import { tenants } from "./tenants.js";

export const userRoles = pgTable(
    "user_roles",
    {
        tenantId: uuid("tenant_id").references(() => tenants.id, {
            onDelete: "cascade",
        }),

        userId: uuid("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),

        roleId: uuid("role_id")
            .notNull()
            .references(() => roles.id, { onDelete: "cascade" }),

        assignedAt: timestamp("assigned_at").defaultNow().notNull(),
    },
    (table) => [
        primaryKey({
            columns: [table.userId, table.roleId],
        }),
    ]
);