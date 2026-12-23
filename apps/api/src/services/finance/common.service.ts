import { and, asc, eq, isNull, lte } from "drizzle-orm";
import type { Request, Response } from "express";

import {
    financeAccounts,
    financeBankAccounts,
    financeBankTransactions,
    financeCategories,
    roles,
    userRoles,
} from "@school-saas/database";

import { getDatabase } from "../../config/db.js";
import {
    minorUnitsToDecimalString,
    parseMoneyToMinorUnits,
    sumMinorUnits,
} from "../../utils/money.utils.js";

import { FinancePostingError } from "./posting.service.js";
import type { FinanceTransaction } from "./types.js";

export type FinanceRequestContext = {
    tenantId: string;
    userId: string;
    ipAddress: string | null;
    userAgent: string | null;
};

export type PaginationMeta = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

export function getFinanceContext(req: Request): FinanceRequestContext {
    const tenantId = req.user?.tenantId;
    const userId = req.user?.userId;

    if (!tenantId || !userId) {
        throw new FinancePostingError("School tenant is required", 403);
    }

    return {
        tenantId,
        userId,
        ipAddress: req.ip ?? null,
        userAgent: req.headers["user-agent"] ?? null,
    };
}

export function getPaginationMeta(
    page: number,
    limit: number,
    total: number
): PaginationMeta {
    return {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    };
}

export function isUniqueViolationError(error: unknown): boolean {
    let current: unknown = error;

    while (typeof current === "object" && current !== null) {
        const value = current as { code?: unknown; cause?: unknown };

        if (value.code === "23505") {
            return true;
        }

        current = value.cause;
    }

    return false;
}

export function normalizeSearch(value: string | undefined): string | null {
    const trimmed = value?.trim();

    if (!trimmed) {
        return null;
    }

    return `%${trimmed
        .replaceAll("\\", "\\\\")
        .replaceAll("%", "\\%")
        .replaceAll("_", "\\_")}%`;
}

export async function getUserRoleNames(
    tenantId: string,
    userId: string
): Promise<string[]> {
    const db = getDatabase();

    const result = await db
        .select({ name: roles.name })
        .from(userRoles)
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(
            and(
                eq(userRoles.tenantId, tenantId),
                eq(userRoles.userId, userId),
                eq(roles.tenantId, tenantId)
            )
        );

    return result.map((row) => row.name);
}

export async function isSchoolOwner(
    tenantId: string,
    userId: string
): Promise<boolean> {
    const roleNames = await getUserRoleNames(tenantId, userId);

    return roleNames.includes("SCHOOL_OWNER");
}

export function sendFinanceError(
    res: Response,
    error: unknown,
    fallbackMessage: string
): Response {
    if (error instanceof FinancePostingError) {
        return res.status(error.status).json({
            success: false,
            message: error.message,
        });
    }

    if (isUniqueViolationError(error)) {
        return res.status(409).json({
            success: false,
            message:
                "This record conflicts with an existing Finance record",
        });
    }

    console.error(`${fallbackMessage}:`, error);

    return res.status(500).json({
        success: false,
        message: fallbackMessage,
    });
}

export async function getAccountByCode(
    tx: FinanceTransaction,
    tenantId: string,
    code: string
) {
    const [account] = await tx
        .select()
        .from(financeAccounts)
        .where(
            and(
                eq(financeAccounts.tenantId, tenantId),
                eq(financeAccounts.code, code)
            )
        )
        .limit(1);

    return account ?? null;
}

export async function getCashAccount(
    tx: FinanceTransaction,
    tenantId: string
) {
    const [cashAccount] = await tx
        .select()
        .from(financeAccounts)
        .where(
            and(
                eq(financeAccounts.tenantId, tenantId),
                eq(financeAccounts.type, "ASSET"),
                eq(financeAccounts.isCash, true),
                eq(financeAccounts.isActive, true)
            )
        )
        .orderBy(asc(financeAccounts.code))
        .limit(1);

    if (cashAccount) {
        return cashAccount;
    }

    return getAccountByCode(tx, tenantId, "1000");
}

export async function getSettlementAccount(
    tx: FinanceTransaction,
    tenantId: string,
    input: {
        bankAccountId?: string | null;
        paymentMode: string;
    }
) {
    if (input.bankAccountId) {
        const [bankAccount] = await tx
            .select({
                id: financeBankAccounts.id,
                accountId: financeBankAccounts.accountId,
                isActive: financeBankAccounts.isActive,
                ledgerIsActive: financeAccounts.isActive,
                ledgerType: financeAccounts.type,
            })
            .from(financeBankAccounts)
            .innerJoin(
                financeAccounts,
                and(
                    eq(financeAccounts.id, financeBankAccounts.accountId),
                    eq(financeAccounts.tenantId, tenantId)
                )
            )
            .where(
                and(
                    eq(financeBankAccounts.id, input.bankAccountId),
                    eq(financeBankAccounts.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!bankAccount) {
            throw new FinancePostingError("Bank account not found", 404);
        }

        if (!bankAccount.isActive || !bankAccount.ledgerIsActive) {
            throw new FinancePostingError(
                "Bank account is inactive and cannot be used for posting",
                409
            );
        }

        if (bankAccount.ledgerType !== "ASSET") {
            throw new FinancePostingError(
                "Bank account ledger must be an asset account",
                400
            );
        }

        return {
            accountId: bankAccount.accountId,
            bankAccountId: bankAccount.id,
        };
    }

    if (input.paymentMode === "CASH") {
        const cashAccount = await getCashAccount(tx, tenantId);

        if (!cashAccount?.isActive) {
            throw new FinancePostingError(
                "Cash account is not configured. Initialize Finance setup first.",
                409
            );
        }

        return { accountId: cashAccount.id, bankAccountId: null };
    }

    const [bankLedger] = await tx
        .select({
            accountId: financeBankAccounts.accountId,
            bankAccountId: financeBankAccounts.id,
        })
        .from(financeBankAccounts)
        .innerJoin(
            financeAccounts,
            and(
                eq(financeAccounts.id, financeBankAccounts.accountId),
                eq(financeAccounts.tenantId, tenantId)
            )
        )
        .where(
            and(
                eq(financeBankAccounts.tenantId, tenantId),
                eq(financeBankAccounts.isActive, true),
                eq(financeAccounts.isActive, true)
            )
        )
        .orderBy(asc(financeBankAccounts.bankName))
        .limit(1);

    if (bankLedger) {
        return {
            accountId: bankLedger.accountId,
            bankAccountId: bankLedger.bankAccountId,
        };
    }

    const cashAccount = await getCashAccount(tx, tenantId);

    if (!cashAccount?.isActive) {
        throw new FinancePostingError(
            "No active cash or bank account is configured for posting",
            409
        );
    }

    return { accountId: cashAccount.id, bankAccountId: null };
}

export async function getCategoryAccount(
    tx: FinanceTransaction,
    tenantId: string,
    categoryId: string,
    expectedKind: "INCOME" | "EXPENSE"
) {
    const [category] = await tx
        .select({
            id: financeCategories.id,
            name: financeCategories.name,
            isActive: financeCategories.isActive,
            accountId: financeCategories.accountId,
        })
        .from(financeCategories)
        .where(
            and(
                eq(financeCategories.id, categoryId),
                eq(financeCategories.tenantId, tenantId),
                eq(financeCategories.kind, expectedKind)
            )
        )
        .limit(1);

    if (!category) {
        throw new FinancePostingError(
            `${expectedKind === "INCOME" ? "Income" : "Expense"} category not found`,
            404
        );
    }

    if (!category.isActive) {
        throw new FinancePostingError("Category is inactive", 409);
    }

    if (!category.accountId) {
        throw new FinancePostingError(
            "Category does not have a ledger account",
            409
        );
    }

    const [account] = await tx
        .select({
            id: financeAccounts.id,
            type: financeAccounts.type,
            isActive: financeAccounts.isActive,
        })
        .from(financeAccounts)
        .where(
            and(
                eq(financeAccounts.id, category.accountId),
                eq(financeAccounts.tenantId, tenantId)
            )
        )
        .limit(1);

    if (!account || !account.isActive) {
        throw new FinancePostingError(
            "Category does not have an active ledger account",
            409
        );
    }

    if (account.type !== expectedKind) {
        throw new FinancePostingError(
            "Category ledger account type does not match the category",
            409
        );
    }

    return {
        categoryId: category.id,
        categoryName: category.name,
        accountId: account.id,
    };
}

export async function getBankBookBalance(
    tx: FinanceTransaction,
    tenantId: string,
    bankAccountId: string,
    asOfDate: string
): Promise<string> {
    const [bankAccount] = await tx
        .select({ openingBalance: financeBankAccounts.openingBalance })
        .from(financeBankAccounts)
        .where(
            and(
                eq(financeBankAccounts.id, bankAccountId),
                eq(financeBankAccounts.tenantId, tenantId)
            )
        )
        .limit(1);

    if (!bankAccount) {
        throw new FinancePostingError("Bank account not found", 404);
    }

    const movementRows = await tx
        .select({
            type: financeBankTransactions.type,
            amount: financeBankTransactions.amount,
        })
        .from(financeBankTransactions)
        .where(
            and(
                eq(financeBankTransactions.tenantId, tenantId),
                eq(
                    financeBankTransactions.bankAccountId,
                    bankAccountId
                ),
                lte(
                    financeBankTransactions.transactionDate,
                    asOfDate
                )
            )
        );

    const netMinor = sumMinorUnits(
        movementRows.map((row) => {
                const amount = parseMoneyToMinorUnits(row.amount) ?? 0n;

                if (
                    row.type === "DEPOSIT" ||
                    row.type === "TRANSFER_IN"
                ) {
                    return amount;
                }

                if (
                    row.type === "WITHDRAWAL" ||
                    row.type === "TRANSFER_OUT"
                ) {
                    return -amount;
                }

                return 0n;
            })
    );

    const openingMinor =
        parseMoneyToMinorUnits(bankAccount.openingBalance) ?? 0n;

    return minorUnitsToDecimalString(
        sumMinorUnits([openingMinor, netMinor])
    );
}

export async function assertNoUnpostedSetup(
    tx: FinanceTransaction,
    tenantId: string
): Promise<void> {
    const [account] = await tx
        .select({ id: financeAccounts.id })
        .from(financeAccounts)
        .where(
            and(
                eq(financeAccounts.tenantId, tenantId),
                isNull(financeAccounts.parentId),
                eq(financeAccounts.code, "1000")
            )
        )
        .limit(1);

    if (!account) {
        throw new FinancePostingError(
            "Finance is not initialized. Run Finance setup first.",
            409
        );
    }
}
