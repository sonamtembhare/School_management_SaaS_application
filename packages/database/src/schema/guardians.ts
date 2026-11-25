import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const guardians = pgTable("guardians", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id")
        .notNull()
        .references(() => tenants.id, { onDelete: "cascade" }),

    userId: uuid("user_id").references(() => users.id, {
        onDelete: "set null",
    }),

    name: varchar("name", { length: 255 }).notNull(),

    email: varchar("email", { length: 255 }),

    phone: varchar("phone", { length: 20 }).notNull(),

    alternatePhone: varchar("alternate_phone", { length: 20 }),

    occupation: varchar("occupation", { length: 150 }),

    address: text("address"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});