import {
    pgTable,
    uuid,
    varchar,
    date,
    boolean,
    timestamp,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const employees = pgTable("employees", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id")
        .notNull()
        .references(() => tenants.id, { onDelete: "cascade" }),

    userId: uuid("user_id").references(() => users.id, {
        onDelete: "set null",
    }),

    employeeNumber: varchar("employee_number", { length: 50 }).notNull(),

    firstName: varchar("first_name", { length: 100 }).notNull(),

    lastName: varchar("last_name", { length: 100 }),

    email: varchar("email", { length: 255 }),

    phone: varchar("phone", { length: 20 }).notNull(),

    designation: varchar("designation", { length: 100 }).notNull(),

    joiningDate: date("joining_date").notNull(),

    isActive: boolean("is_active").notNull().default(true),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});