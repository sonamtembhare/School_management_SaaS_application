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
import { financeBankAccounts } from "./finance-bank-accounts.js";

export const financeBankReconciliations = pgTable(
    "finance_bank_reconciliations",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        bankAccountId: uuid("bank_account_id").notNull(),

        statementDate: date("statement_date").notNull(),

        statementBalance: numeric("statement_balance", {
            precision: 14,
            scale: 2,
        }).notNull(),

        bookBalance: numeric("book_balance", {
            precision: 14,
            scale: 2,
        }).notNull(),

        difference: numeric("difference", {
            precision: 14,
            scale: 2,
        }).notNull(),

        // OPEN | RECONCILED
        status: varchar("status", { length: 20 })
            .notNull()
            .default("OPEN"),

        notes: text("notes"),

        reconciledBy: uuid("reconciled_by").references(
            () => users.id,
            { onDelete: "set null" }
        ),

        reconciledAt: timestamp("reconciled_at"),

        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(
            table.tenantId,
            table.bankAccountId,
            table.statementDate
        ),
        // Referenced side for tenant-aware reconciliation links from
        // bank transactions.
        unique("finance_bank_reconciliations_tenant_id_id_unique").on(
            table.tenantId,
            table.id
        ),
        foreignKey({
            columns: [table.tenantId, table.bankAccountId],
            foreignColumns: [
                financeBankAccounts.tenantId,
                financeBankAccounts.id,
            ],
            name: "finance_bank_reconciliations_tenant_account_fk",
        }).onDelete("cascade"),
        check(
            "finance_bank_reconciliations_statement_non_negative",
            sql`${table.statementBalance} >= 0`
        ),
        check(
            "finance_bank_reconciliations_book_non_negative",
            sql`${table.bookBalance} >= 0`
        ),
        index("finance_bank_reconciliations_tenant_idx").on(
            table.tenantId,
            table.bankAccountId
        ),
    ]
);