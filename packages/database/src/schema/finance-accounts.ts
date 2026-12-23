import {
    pgTable,
    uuid,
    varchar,
    text,
    numeric,
    boolean,
    date,
    timestamp,
    unique,
    index,
    check,
    foreignKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";

export const financeAccounts = pgTable(
    "finance_accounts",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        code: varchar("code", { length: 30 }).notNull(),

        name: varchar("name", { length: 150 }).notNull(),

        // ASSET | LIABILITY | EQUITY | INCOME | EXPENSE
        type: varchar("type", { length: 20 }).notNull(),

        parentId: uuid("parent_id"),

        isCash: boolean("is_cash").notNull().default(false),

        isSystem: boolean("is_system").notNull().default(false),

        isActive: boolean("is_active").notNull().default(true),

        openingBalance: numeric("opening_balance", {
            precision: 14,
            scale: 2,
        })
            .notNull()
            .default("0"),

        openingDate: date("opening_date"),

        description: text("description"),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.tenantId, table.code),
        // Referenced side for tenant-aware composite FKs.
        unique("finance_accounts_tenant_id_id_unique").on(
            table.tenantId,
            table.id
        ),
        // A parent account must belong to the same tenant.
        foreignKey({
            columns: [table.tenantId, table.parentId],
            foreignColumns: [table.tenantId, table.id],
            name: "finance_accounts_tenant_parent_fk",
        }).onDelete("restrict"),
        check(
            "finance_accounts_opening_balance_non_negative",
            sql`${table.openingBalance} >= 0`
        ),
        index("finance_accounts_tenant_type_idx").on(
            table.tenantId,
            table.type
        ),
        index("finance_accounts_tenant_parent_idx").on(
            table.tenantId,
            table.parentId
        ),
    ]
);