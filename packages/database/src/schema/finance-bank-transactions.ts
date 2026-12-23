import {
    pgTable,
    uuid,
    varchar,
    text,
    numeric,
    date,
    timestamp,
    index,
    check,
    foreignKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { users } from "./users.js";
import { financeBankAccounts } from "./finance-bank-accounts.js";
import { financeBankReconciliations } from "./finance-bank-reconciliations.js";
import { financeJournals } from "./finance-journals.js";

export const financeBankTransactions = pgTable(
    "finance_bank_transactions",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        bankAccountId: uuid("bank_account_id").notNull(),

        transactionDate: date("transaction_date").notNull(),

        // DEPOSIT | WITHDRAWAL | TRANSFER_IN | TRANSFER_OUT
        type: varchar("type", { length: 20 }).notNull(),

        amount: numeric("amount", {
            precision: 14,
            scale: 2,
        }).notNull(),

        reference: varchar("reference", { length: 100 }),

        description: text("description"),

        transferGroupId: uuid("transfer_group_id"),

        // A bank transaction can belong to at most one reconciliation.
        // Reusing a transaction in another reconciliation is rejected by
        // the API and by the conditional row update.
        reconciliationId: uuid("reconciliation_id"),

        journalId: uuid("journal_id"),

        createdBy: uuid("created_by").references(() => users.id, {
            onDelete: "set null",
        }),

        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [
        foreignKey({
            columns: [table.tenantId, table.bankAccountId],
            foreignColumns: [
                financeBankAccounts.tenantId,
                financeBankAccounts.id,
            ],
            name: "finance_bank_transactions_tenant_account_fk",
        }).onDelete("cascade"),
        foreignKey({
            columns: [table.tenantId, table.reconciliationId],
            foreignColumns: [
                financeBankReconciliations.tenantId,
                financeBankReconciliations.id,
            ],
            name: "finance_bank_transactions_tenant_reconciliation_fk",
        }).onDelete("set null"),
        foreignKey({
            columns: [table.tenantId, table.journalId],
            foreignColumns: [
                financeJournals.tenantId,
                financeJournals.id,
            ],
            name: "finance_bank_transactions_tenant_journal_fk",
        }).onDelete("restrict"),
        check(
            "finance_bank_transactions_amount_positive",
            sql`${table.amount} > 0`
        ),
        index("finance_bank_transactions_tenant_account_idx").on(
            table.tenantId,
            table.bankAccountId,
            table.transactionDate
        ),
        index("finance_bank_transactions_tenant_transfer_idx").on(
            table.tenantId,
            table.transferGroupId
        ),
        index("finance_bank_transactions_tenant_reconciliation_idx").on(
            table.tenantId,
            table.reconciliationId
        ),
    ]
);