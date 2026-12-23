import {
    pgTable,
    uuid,
    text,
    numeric,
    timestamp,
    index,
    check,
    foreignKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { financeJournals } from "./finance-journals.js";
import { financeAccounts } from "./finance-accounts.js";

export const financeJournalLines = pgTable(
    "finance_journal_lines",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        journalId: uuid("journal_id").notNull(),

        accountId: uuid("account_id").notNull(),

        debit: numeric("debit", {
            precision: 14,
            scale: 2,
        })
            .notNull()
            .default("0"),

        credit: numeric("credit", {
            precision: 14,
            scale: 2,
        })
            .notNull()
            .default("0"),

        description: text("description"),

        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [
        // Journal and account must both belong to the row's tenant.
        foreignKey({
            columns: [table.tenantId, table.journalId],
            foreignColumns: [
                financeJournals.tenantId,
                financeJournals.id,
            ],
            name: "finance_journal_lines_tenant_journal_fk",
        }).onDelete("cascade"),
        foreignKey({
            columns: [table.tenantId, table.accountId],
            foreignColumns: [
                financeAccounts.tenantId,
                financeAccounts.id,
            ],
            name: "finance_journal_lines_tenant_account_fk",
        }).onDelete("restrict"),
        index("finance_journal_lines_tenant_journal_idx").on(
            table.tenantId,
            table.journalId
        ),
        index("finance_journal_lines_tenant_account_idx").on(
            table.tenantId,
            table.accountId
        ),
        check(
            "finance_journal_lines_non_negative",
            sql`${table.debit} >= 0 and ${table.credit} >= 0`
        ),
        // Exactly one side of each line must be positive.
        check(
            "finance_journal_lines_single_sided",
            sql`(${table.debit} > 0) <> (${table.credit} > 0)`
        ),
    ]
);