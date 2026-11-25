import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const announcements = pgTable("announcements", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id")
        .notNull()
        .references(() => tenants.id, { onDelete: "cascade" }),

    title: varchar("title", { length: 255 }).notNull(),

    content: text("content").notNull(),

    targetAudience: varchar("target_audience", { length: 50 })
        .notNull()
        .default("all"),

    publishedBy: uuid("published_by")
        .notNull()
        .references(() => users.id),

    publishedAt: timestamp("published_at"),

    expiresAt: timestamp("expires_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});