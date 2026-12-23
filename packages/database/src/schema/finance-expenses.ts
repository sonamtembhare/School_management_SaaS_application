import {
    pgTable,
    uuid,
    varchar,
    text,
    numeric,
    date,
    timestamp,
    unique,
    index,
    check,
    foreignKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { users } from "./users.js";
import { financeCategories } from "./finance-categories.js";
import { financeBankAccounts } from "./finance-bank-accounts.js";
import { financeJournals } from "./finance-journals.js";

export const financeExpenses = pgTable(
    "finance_expenses",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        categoryId: uuid("category_id").notNull(),

        amount: numeric("amount", {
            precision: 14,
            scale: 2,
        }).notNull(),

        expenseDate: date("expense_date").notNull(),

        // CASH | BANK | UPI | CHEQUE | CARD | OTHER
        paymentMode: varchar("payment_mode", {
            length: 30,
        }).notNull(),

        bankAccountId: uuid("bank_account_id"),

        vendorName: varchar("vendor_name", { length: 150 }),

        invoiceNumber: varchar("invoice_number", { length: 100 }),

        description: text("description"),

        receiptKey: text("receipt_key"),

        // PENDING | APPROVED | REJECTED
        approvalStatus: varchar("approval_status", {
            length: 20,
        })
            .notNull()
            .default("PENDING"),

        approvedBy: uuid("approved_by").references(() => users.id, {
            onDelete: "set null",
        }),

        approvedAt: timestamp("approved_at"),

        // DRAFT | POSTED | REVERSED | VOID
        status: varchar("status", { length: 20 })
            .notNull()
            .default("DRAFT"),

        journalId: uuid("journal_id"),

        createdBy: uuid("created_by").references(() => users.id, {
            onDelete: "set null",
        }),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.tenantId, table.invoiceNumber),
        foreignKey({
            columns: [table.tenantId, table.categoryId],
            foreignColumns: [
                financeCategories.tenantId,
                financeCategories.id,
            ],
            name: "finance_expenses_tenant_category_fk",
        }).onDelete("restrict"),
        foreignKey({
            columns: [table.tenantId, table.bankAccountId],
            foreignColumns: [
                financeBankAccounts.tenantId,
                financeBankAccounts.id,
            ],
            name: "finance_expenses_tenant_bank_account_fk",
        }).onDelete("restrict"),
        foreignKey({
            columns: [table.tenantId, table.journalId],
            foreignColumns: [
                financeJournals.tenantId,
                financeJournals.id,
            ],
            name: "finance_expenses_tenant_journal_fk",
        }).onDelete("restrict"),
        check(
            "finance_expenses_amount_positive",
            sql`${table.amount} > 0`
        ),
        index("finance_expenses_tenant_date_idx").on(
            table.tenantId,
            table.expenseDate
        ),
        index("finance_expenses_tenant_category_idx").on(
            table.tenantId,
            table.categoryId
        ),
        index("finance_expenses_tenant_approval_idx").on(
            table.tenantId,
            table.approvalStatus
        ),
    ]
);