import {
    pgTable,
    uuid,
    varchar,
    numeric,
    date,
    text,
    timestamp,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { students } from "./students.js";
import { feeStructures } from "./fee-structures.js";
import { users } from "./users.js";

export const feePayments = pgTable("fee_payments", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id")
        .notNull()
        .references(() => tenants.id, { onDelete: "cascade" }),

    studentId: uuid("student_id")
        .notNull()
        .references(() => students.id),

    feeStructureId: uuid("fee_structure_id")
        .notNull()
        .references(() => feeStructures.id),

    amount: numeric("amount", {
        precision: 10,
        scale: 2,
    }).notNull(),
    paymentMethod: varchar("payment_method", { length: 50 }).notNull(),

    transactionReference: varchar("transaction_reference", {
        length: 255,
    }),

    paymentDate: date("payment_date").notNull(),

    status: varchar("status", { length: 30 }).notNull().default("pending"),

    remarks: text("remarks"),

    receivedBy: uuid("received_by").references(() => users.id),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});