import {
    pgTable,
    uuid,
    varchar,
    text,
    numeric,
    date,
    timestamp,
    unique,
    uniqueIndex,
    index,
    check,
    foreignKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const financeJournals = pgTable(
    "finance_journals",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        voucherNumber: varchar("voucher_number", {
            length: 50,
        }).notNull(),

        // RECEIPT | PAYMENT | CONTRA | JOURNAL
        voucherType: varchar("voucher_type", {
            length: 20,
        }).notNull(),

        entryDate: date("entry_date").notNull(),

        narration: text("narration"),

        // INCOME | EXPENSE | FEE_PAYMENT | BANK_TRANSACTION | MANUAL
        referenceType: varchar("reference_type", {
            length: 30,
        }),

        referenceId: uuid("reference_id"),

        // DRAFT | POSTED | REVERSED. Journals are created DRAFT, lines
        // are inserted, then the journal is posted (DRAFT -> POSTED).
        status: varchar("status", { length: 20 })
            .notNull()
            .default("DRAFT"),

        reversalOfId: uuid("reversal_of_id"),

        totalDebit: numeric("total_debit", {
            precision: 14,
            scale: 2,
        })
            .notNull()
            .default("0"),

        totalCredit: numeric("total_credit", {
            precision: 14,
            scale: 2,
        })
            .notNull()
            .default("0"),

        postedBy: uuid("posted_by").references(() => users.id, {
            onDelete: "set null",
        }),

        postedAt: timestamp("posted_at"),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.tenantId, table.voucherNumber),
        // Idempotency guard for system-generated journals (income,
        // expenses, fee collections, bank transactions).
        unique().on(
            table.tenantId,
            table.referenceType,
            table.referenceId
        ),
        // Referenced side for tenant-aware composite FKs (reversal).
        unique("finance_journals_tenant_id_id_unique").on(
            table.tenantId,
            table.id
        ),
        // A reversal must reference a journal in the same tenant.
        foreignKey({
            columns: [table.tenantId, table.reversalOfId],
            foreignColumns: [table.tenantId, table.id],
            name: "finance_journals_tenant_reversal_fk",
        }).onDelete("restrict"),
        check(
            "finance_journals_totals_non_negative",
            sql`${table.totalDebit} >= 0 and ${table.totalCredit} >= 0`
        ),
        // Header-level balance guarantee for posted entries. The
        // deferred trigger (custom SQL) additionally verifies that the
        // header totals equal the sum of the lines at commit time.
        check(
            "finance_journals_posted_balanced",
            sql`${table.status} <> 'POSTED' or ${table.totalDebit} = ${table.totalCredit}`
        ),
        check(
            "finance_journals_reversal_not_self",
            sql`${table.reversalOfId} is null or ${table.reversalOfId} <> ${table.id}`
        ),
        check(
            "finance_journals_status_valid",
            sql`${table.status} in ('DRAFT', 'POSTED', 'REVERSED')`
        ),
        // POSTED and REVERSED journals must carry the posting user and
        // timestamp. DRAFT journals may leave them null.
        check(
            "finance_journals_posted_metadata_required",
            sql`${table.status} = 'DRAFT' or (${table.postedBy} is not null and ${table.postedAt} is not null)`
        ),
        // At most one reversal journal per original journal.
        uniqueIndex("finance_journals_tenant_reversal_unique")
            .on(table.tenantId, table.reversalOfId)
            .where(sql`${table.reversalOfId} is not null`),
        index("finance_journals_tenant_date_idx").on(
            table.tenantId,
            table.entryDate
        ),
        index("finance_journals_tenant_type_idx").on(
            table.tenantId,
            table.voucherType
        ),
    ]
);