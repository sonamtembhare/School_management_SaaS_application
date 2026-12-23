import {
    pgTable,
    uuid,
    varchar,
    numeric,
    date,
    boolean,
    timestamp,
    unique,
    index,
    check,
    foreignKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { users } from "./users.js";
import { financeAccounts } from "./finance-accounts.js";

export const financeBankAccounts = pgTable(
    "finance_bank_accounts",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        bankName: varchar("bank_name", { length: 150 }).notNull(),

        accountName: varchar("account_name", {
            length: 150,
        }).notNull(),

        // Only the last four digits are stored. Full account numbers,
        // internet-banking PINs and passwords are never persisted.
        accountNumberLast4: varchar("account_number_last4", {
            length: 4,
        }).notNull(),

        branch: varchar("branch", { length: 150 }),

        ifsc: varchar("ifsc", { length: 20 }),

        openingBalance: numeric("opening_balance", {
            precision: 14,
            scale: 2,
        })
            .notNull()
            .default("0"),

        openingDate: date("opening_date"),

        accountId: uuid("account_id").notNull(),

        isActive: boolean("is_active").notNull().default(true),

        createdBy: uuid("created_by").references(() => users.id, {
            onDelete: "set null",
        }),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        // One bank account maps to exactly one chart-of-accounts asset.
        unique().on(table.tenantId, table.accountId),
        // Referenced side for tenant-aware composite FKs.
        unique("finance_bank_accounts_tenant_id_id_unique").on(
            table.tenantId,
            table.id
        ),
        foreignKey({
            columns: [table.tenantId, table.accountId],
            foreignColumns: [
                financeAccounts.tenantId,
                financeAccounts.id,
            ],
            name: "finance_bank_accounts_tenant_account_fk",
        }).onDelete("restrict"),
        check(
            "finance_bank_accounts_opening_balance_non_negative",
            sql`${table.openingBalance} >= 0`
        ),
        index("finance_bank_accounts_tenant_idx").on(
            table.tenantId,
            table.bankName
        ),
    ]
);