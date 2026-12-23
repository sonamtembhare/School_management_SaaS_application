import {
    pgTable,
    uuid,
    varchar,
    text,
    boolean,
    timestamp,
    unique,
    index,
    foreignKey,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { financeAccounts } from "./finance-accounts.js";

export const financeCategories = pgTable(
    "finance_categories",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        // INCOME | EXPENSE
        kind: varchar("kind", { length: 20 }).notNull(),

        name: varchar("name", { length: 150 }).notNull(),

        accountId: uuid("account_id"),

        isSystem: boolean("is_system").notNull().default(false),

        isActive: boolean("is_active").notNull().default(true),

        description: text("description"),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.tenantId, table.kind, table.name),
        // Referenced side for tenant-aware composite FKs.
        unique("finance_categories_tenant_id_id_unique").on(
            table.tenantId,
            table.id
        ),
        // A category's account must belong to the same tenant.
        foreignKey({
            columns: [table.tenantId, table.accountId],
            foreignColumns: [
                financeAccounts.tenantId,
                financeAccounts.id,
            ],
            name: "finance_categories_tenant_account_fk",
        }).onDelete("restrict"),
        index("finance_categories_tenant_kind_idx").on(
            table.tenantId,
            table.kind
        ),
    ]
);