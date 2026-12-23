import { and, eq } from "drizzle-orm";

import {
    financeAccounts,
    financeCategories,
} from "@school-saas/database";

import { writeFinanceAudit } from "./audit.service.js";
import type { FinanceTransaction } from "./types.js";

export type FinanceAccountType =
    | "ASSET"
    | "LIABILITY"
    | "EQUITY"
    | "INCOME"
    | "EXPENSE";

export type FinanceCategoryKind = "INCOME" | "EXPENSE";

export type DefaultFinanceAccount = {
    code: string;
    name: string;
    type: FinanceAccountType;
    parentCode?: string;
    isCash?: boolean;
    description?: string;
};

export type DefaultFinanceCategory = {
    kind: FinanceCategoryKind;
    name: string;
    accountCode: string;
};

export const DEFAULT_FINANCE_ACCOUNTS: DefaultFinanceAccount[] = [
    {
        code: "1000",
        name: "Cash in Hand",
        type: "ASSET",
        isCash: true,
    },
    {
        code: "1010",
        name: "Bank Accounts",
        type: "ASSET",
        description: "Parent account for school bank accounts",
    },
    {
        code: "1100",
        name: "Accounts Receivable",
        type: "ASSET",
        description: "Outstanding student fees",
    },
    {
        code: "2000",
        name: "Accounts Payable",
        type: "LIABILITY",
    },
    {
        code: "3000",
        name: "Opening Balance Equity",
        type: "EQUITY",
    },
    {
        code: "4000",
        name: "Fee Income",
        type: "INCOME",
    },
    {
        code: "4010",
        name: "Admission Fees",
        type: "INCOME",
        parentCode: "4000",
    },
    {
        code: "4020",
        name: "Tuition Fees",
        type: "INCOME",
        parentCode: "4000",
    },
    {
        code: "4030",
        name: "Examination Fees",
        type: "INCOME",
        parentCode: "4000",
    },
    {
        code: "4040",
        name: "Transport Fees",
        type: "INCOME",
        parentCode: "4000",
    },
    {
        code: "4090",
        name: "Other School Income",
        type: "INCOME",
        parentCode: "4000",
    },
    {
        code: "5000",
        name: "Operating Expenses",
        type: "EXPENSE",
    },
    {
        code: "5010",
        name: "Staff Salaries",
        type: "EXPENSE",
        parentCode: "5000",
    },
    {
        code: "5020",
        name: "Electricity",
        type: "EXPENSE",
        parentCode: "5000",
    },
    {
        code: "5030",
        name: "Water",
        type: "EXPENSE",
        parentCode: "5000",
    },
    {
        code: "5040",
        name: "Maintenance",
        type: "EXPENSE",
        parentCode: "5000",
    },
    {
        code: "5050",
        name: "Transport",
        type: "EXPENSE",
        parentCode: "5000",
    },
    {
        code: "5060",
        name: "Classroom Supplies",
        type: "EXPENSE",
        parentCode: "5000",
    },
    {
        code: "5070",
        name: "Laboratory Expenses",
        type: "EXPENSE",
        parentCode: "5000",
    },
    {
        code: "5080",
        name: "Sports Expenses",
        type: "EXPENSE",
        parentCode: "5000",
    },
    {
        code: "5090",
        name: "Office Expenses",
        type: "EXPENSE",
        parentCode: "5000",
    },
    {
        code: "5095",
        name: "Other Expenses",
        type: "EXPENSE",
        parentCode: "5000",
    },
];

export const DEFAULT_FINANCE_CATEGORIES: DefaultFinanceCategory[] = [
    { kind: "INCOME", name: "Admission Fees", accountCode: "4010" },
    { kind: "INCOME", name: "Tuition Fees", accountCode: "4020" },
    { kind: "INCOME", name: "Examination Fees", accountCode: "4030" },
    { kind: "INCOME", name: "Transport Fees", accountCode: "4040" },
    { kind: "INCOME", name: "Other School Income", accountCode: "4090" },
    { kind: "EXPENSE", name: "Staff Salaries", accountCode: "5010" },
    { kind: "EXPENSE", name: "Electricity", accountCode: "5020" },
    { kind: "EXPENSE", name: "Water", accountCode: "5030" },
    { kind: "EXPENSE", name: "Maintenance", accountCode: "5040" },
    { kind: "EXPENSE", name: "Transport", accountCode: "5050" },
    { kind: "EXPENSE", name: "Classroom Supplies", accountCode: "5060" },
    { kind: "EXPENSE", name: "Laboratory Expenses", accountCode: "5070" },
    { kind: "EXPENSE", name: "Sports Expenses", accountCode: "5080" },
    { kind: "EXPENSE", name: "Office Expenses", accountCode: "5090" },
    { kind: "EXPENSE", name: "Other Expenses", accountCode: "5095" },
];

// Idempotently provisions the default chart of accounts and income /
// expense categories for a single tenant. Intended to be called by the
// future `/api/finance/setup` endpoint (Phase 2), never by a seed script.
export async function ensureDefaultFinanceSetup(
    tx: FinanceTransaction,
    tenantId: string,
    userId?: string | null
): Promise<{ accounts: number; categories: number }> {
    const parents = DEFAULT_FINANCE_ACCOUNTS.filter(
        (account) => !account.parentCode
    );
    const children = DEFAULT_FINANCE_ACCOUNTS.filter(
        (account) => Boolean(account.parentCode)
    );

    for (const account of [...parents, ...children]) {
        let parentId: string | null = null;

        if (account.parentCode) {
            const [parent] = await tx
                .select({ id: financeAccounts.id })
                .from(financeAccounts)
                .where(
                    and(
                        eq(financeAccounts.tenantId, tenantId),
                        eq(
                            financeAccounts.code,
                            account.parentCode
                        )
                    )
                )
                .limit(1);

            parentId = parent?.id ?? null;
        }

        await tx
            .insert(financeAccounts)
            .values({
                tenantId,
                code: account.code,
                name: account.name,
                type: account.type,
                parentId,
                isCash: account.isCash ?? false,
                isSystem: true,
                description: account.description ?? null,
            })
            .onConflictDoNothing({
                target: [financeAccounts.tenantId, financeAccounts.code],
            });
    }

    for (const category of DEFAULT_FINANCE_CATEGORIES) {
        const [account] = await tx
            .select({ id: financeAccounts.id })
            .from(financeAccounts)
            .where(
                and(
                    eq(financeAccounts.tenantId, tenantId),
                    eq(
                        financeAccounts.code,
                        category.accountCode
                    )
                )
            )
            .limit(1);

        await tx
            .insert(financeCategories)
            .values({
                tenantId,
                kind: category.kind,
                name: category.name,
                accountId: account?.id ?? null,
                isSystem: true,
            })
            .onConflictDoNothing({
                target: [
                    financeCategories.tenantId,
                    financeCategories.kind,
                    financeCategories.name,
                ],
            });
    }

    await writeFinanceAudit(
        tx,
        { tenantId, userId },
        {
            action: "SETUP",
            resource: "finance_defaults",
            newValues: {
                accounts: DEFAULT_FINANCE_ACCOUNTS.length,
                categories: DEFAULT_FINANCE_CATEGORIES.length,
            },
        }
    );

    return {
        accounts: DEFAULT_FINANCE_ACCOUNTS.length,
        categories: DEFAULT_FINANCE_CATEGORIES.length,
    };
}