import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
} from "drizzle-orm/pg-core";

export const permissions = pgTable("permissions", {
    id: uuid("id").defaultRandom().primaryKey(),

    name: varchar("name", { length: 150 }).notNull().unique(),

    resource: varchar("resource", { length: 100 }).notNull(),

    action: varchar("action", { length: 50 }).notNull(),

    description: text("description"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
});