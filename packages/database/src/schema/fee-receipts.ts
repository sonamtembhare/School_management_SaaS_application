import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { feePayments } from "./fee-payments.js";

export const feeReceipts = pgTable("fee_receipts", {
    id: uuid("id").defaultRandom().primaryKey(),

    tenantId: uuid("tenant_id")
        .notNull()
        .references(() => tenants.id, { onDelete: "cascade" }),

    paymentId: uuid("payment_id")
        .notNull()
        .unique()
        .references(() => feePayments.id, { onDelete: "cascade" }),

    receiptNumber: varchar("receipt_number", { length: 100 }).notNull(),

    receiptUrl: text("receipt_url"),

    issuedAt: timestamp("issued_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
},
    (table) => [
        unique().on(table.tenantId, table.receiptNumber),
    ]);