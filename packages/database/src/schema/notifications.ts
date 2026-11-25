import {
    pgTable,
    uuid,
    varchar,
    text,
    boolean,
    timestamp,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const notifications = pgTable("notifications", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id")
        .notNull()
        .references(() => tenants.id, { onDelete: "cascade" }),

    userId: uuid("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),

    title: varchar("title", { length: 255 }).notNull(),

    message: text("message").notNull(),

    type: varchar("type", { length: 50 }).notNull(),

    isRead: boolean("is_read").notNull().default(false),

    readAt: timestamp("read_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
});