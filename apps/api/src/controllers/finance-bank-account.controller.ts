import type { Request, Response } from "express";
import { and, asc, eq, ilike, or, sql } from "drizzle-orm";

import {
    financeAccounts,
    financeBankAccounts,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import { writeFinanceAudit } from "../services/finance/audit.service.js";
import { FinancePostingError } from "../services/finance/posting.service.js";
import {
    getFinanceContext,
    getPaginationMeta,
    normalizeSearch,
    sendFinanceError,
} from "../services/finance/common.service.js";
import type {
    CreateFinanceBankAccountInput,
    UpdateFinanceBankAccountInput,
} from "../validators/finance.validator.js";

type BankAccountListQuery = {
    page: number;
    limit: number;
    isActive?: boolean;
    search?: string;
};

function bankAccountSelection() {
    return {
        id: financeBankAccounts.id,
        bankName: financeBankAccounts.bankName,
        accountName: financeBankAccounts.accountName,
        accountNumberLast4: financeBankAccounts.accountNumberLast4,
        branch: financeBankAccounts.branch,
        ifsc: financeBankAccounts.ifsc,
        openingBalance: financeBankAccounts.openingBalance,
        openingDate: financeBankAccounts.openingDate,
        accountId: financeBankAccounts.accountId,
        ledgerCode: financeAccounts.code,
        ledgerName: financeAccounts.name,
        isActive: financeBankAccounts.isActive,
        createdBy: financeBankAccounts.createdBy,
        createdAt: financeBankAccounts.createdAt,
        updatedAt: financeBankAccounts.updatedAt,
    };
}

async function findBankAccount(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    bankAccountId: string
) {
    const [row] = await db
        .select(bankAccountSelection())
        .from(financeBankAccounts)
        .innerJoin(
            financeAccounts,
            and(
                eq(financeBankAccounts.accountId, financeAccounts.id),
                eq(financeAccounts.tenantId, tenantId)
            )
        )
        .where(
            and(
                eq(financeBankAccounts.id, bankAccountId),
                eq(financeBankAccounts.tenantId, tenantId)
            )
        )
        .limit(1);

    return row ?? null;
}

async function validateLedgerAccount(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    accountId: string
) {
    const [account] = await db
        .select({
            id: financeAccounts.id,
            type: financeAccounts.type,
            isActive: financeAccounts.isActive,
            isCash: financeAccounts.isCash,
        })
        .from(financeAccounts)
        .where(
            and(
                eq(financeAccounts.id, accountId),
                eq(financeAccounts.tenantId, tenantId)
            )
        )
        .limit(1);

    if (!account) {
        throw new FinancePostingError("Ledger account not found", 404);
    }

    if (!account.isActive) {
        throw new FinancePostingError(
            "Ledger account is inactive",
            409
        );
    }

    if (account.type !== "ASSET") {
        throw new FinancePostingError(
            "Bank accounts must be linked to an asset ledger account",
            400
        );
    }

    return account;
}

async function generateBankLedgerCode(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    last4: string
): Promise<string> {
    const base = `1010-${last4}`;

    for (let attempt = 0; attempt < 100; attempt += 1) {
        const candidate =
            attempt === 0 ? base : `${base}-${attempt + 1}`;

        const [existing] = await db
            .select({ id: financeAccounts.id })
            .from(financeAccounts)
            .where(
                and(
                    eq(financeAccounts.tenantId, tenantId),
                    eq(financeAccounts.code, candidate)
                )
            )
            .limit(1);

        if (!existing) {
            return candidate;
        }
    }

    throw new FinancePostingError(
        "Could not generate a unique ledger code for the bank account",
        409
    );
}

export async function getFinanceBankAccounts(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const query = res.locals.validatedQuery as BankAccountListQuery;
        const db = getDatabase();
        const conditions = [
            eq(financeBankAccounts.tenantId, context.tenantId),
        ];

        if (query.isActive !== undefined) {
            conditions.push(
                eq(financeBankAccounts.isActive, query.isActive)
            );
        }

        const search = normalizeSearch(query.search);

        if (search) {
            const searchCondition = or(
                ilike(financeBankAccounts.bankName, search),
                ilike(financeBankAccounts.accountName, search),
                ilike(financeBankAccounts.ifsc, search),
                ilike(financeBankAccounts.accountNumberLast4, search)
            );

            if (searchCondition) {
                conditions.push(searchCondition);
            }
        }

        const where = and(...conditions);
        const offset = (query.page - 1) * query.limit;

        const [[countRow], rows] = await Promise.all([
            db
                .select({ count: sql<number>`count(*)::int` })
                .from(financeBankAccounts)
                .where(where),
            db
                .select(bankAccountSelection())
                .from(financeBankAccounts)
                .innerJoin(
                    financeAccounts,
                    and(
                        eq(
                            financeBankAccounts.accountId,
                            financeAccounts.id
                        ),
                        eq(
                            financeAccounts.tenantId,
                            context.tenantId
                        )
                    )
                )
                .where(where)
                .orderBy(
                    asc(financeBankAccounts.bankName),
                    asc(financeBankAccounts.accountName)
                )
                .limit(query.limit)
                .offset(offset),
        ]);

        return res.status(200).json({
            success: true,
            message: "Bank accounts fetched successfully",
            data: {
                items: rows,
                pagination: getPaginationMeta(
                    query.page,
                    query.limit,
                    countRow?.count ?? 0
                ),
            },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to fetch bank accounts"
        );
    }
}

export async function getFinanceBankAccountById(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const db = getDatabase();
        const account = await findBankAccount(
            db,
            context.tenantId,
            req.params.id as string
        );

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Bank account not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Bank account fetched successfully",
            data: account,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to fetch bank account"
        );
    }
}

export async function createFinanceBankAccount(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const body = req.body as CreateFinanceBankAccountInput;
        const last4 = body.accountNumber.slice(-4);
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            let ledgerAccountId = body.accountId ?? null;

            if (ledgerAccountId) {
                await validateLedgerAccount(
                    tx as unknown as ReturnType<typeof getDatabase>,
                    context.tenantId,
                    ledgerAccountId
                );
            } else {
                const [parent] = await tx
                    .select({ id: financeAccounts.id })
                    .from(financeAccounts)
                    .where(
                        and(
                            eq(
                                financeAccounts.tenantId,
                                context.tenantId
                            ),
                            eq(financeAccounts.code, "1010")
                        )
                    )
                    .limit(1);

                const code = await generateBankLedgerCode(
                    tx as unknown as ReturnType<typeof getDatabase>,
                    context.tenantId,
                    last4
                );

                const [ledger] = await tx
                    .insert(financeAccounts)
                    .values({
                        tenantId: context.tenantId,
                        code,
                        name: `${body.bankName} - ${body.accountName} (${last4})`,
                        type: "ASSET",
                        parentId: parent?.id ?? null,
                        isCash: false,
                        isSystem: false,
                        isActive: true,
                        openingBalance: "0.00",
                        openingDate: body.openingDate ?? null,
                        description:
                            body.branch ||
                            body.ifsc ||
                            "Bank ledger account",
                    })
                    .returning({ id: financeAccounts.id });

                if (!ledger) {
                    throw new FinancePostingError(
                        "Failed to create bank ledger account",
                        500
                    );
                }

                ledgerAccountId = ledger.id;
            }

            const [bankAccount] = await tx
                .insert(financeBankAccounts)
                .values({
                    tenantId: context.tenantId,
                    bankName: body.bankName,
                    accountName: body.accountName,
                    accountNumberLast4: last4,
                    branch: body.branch ?? null,
                    ifsc: body.ifsc ?? null,
                    openingBalance: body.openingBalance ?? "0.00",
                    openingDate: body.openingDate ?? null,
                    accountId: ledgerAccountId as string,
                    isActive: body.isActive ?? true,
                    createdBy: context.userId,
                })
                .returning();

            if (!bankAccount) {
                throw new FinancePostingError(
                    "Failed to create bank account",
                    500
                );
            }

            await writeFinanceAudit(tx, context, {
                action: "CREATE",
                resource: "finance_bank_account",
                resourceId: bankAccount.id,
                newValues: {
                    bankName: bankAccount.bankName,
                    accountName: bankAccount.accountName,
                    accountNumberLast4:
                        bankAccount.accountNumberLast4,
                    branch: bankAccount.branch,
                    ifsc: bankAccount.ifsc,
                    accountId: bankAccount.accountId,
                },
            });

            return bankAccount;
        });

        return res.status(201).json({
            success: true,
            message: "Bank account created successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to create bank account"
        );
    }
}

export async function updateFinanceBankAccount(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const bankAccountId = req.params.id as string;
        const body = req.body as UpdateFinanceBankAccountInput;
        const db = getDatabase();

        const existing = await findBankAccount(
            db,
            context.tenantId,
            bankAccountId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Bank account not found",
            });
        }

        const result = await db.transaction(async (tx) => {
            const [bankAccount] = await tx
                .update(financeBankAccounts)
                .set({
                    bankName: body.bankName ?? existing.bankName,
                    accountName:
                        body.accountName ?? existing.accountName,
                    branch:
                        body.branch === undefined
                            ? existing.branch
                            : body.branch,
                    ifsc:
                        body.ifsc === undefined
                            ? existing.ifsc
                            : body.ifsc,
                    isActive: body.isActive ?? existing.isActive,
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(
                            financeBankAccounts.id,
                            existing.id
                        ),
                        eq(
                            financeBankAccounts.tenantId,
                            context.tenantId
                        )
                    )
                )
                .returning();

            await writeFinanceAudit(tx, context, {
                action: "UPDATE",
                resource: "finance_bank_account",
                resourceId: existing.id,
                oldValues: {
                    bankName: existing.bankName,
                    accountName: existing.accountName,
                    branch: existing.branch,
                    ifsc: existing.ifsc,
                    isActive: existing.isActive,
                },
                newValues: {
                    bankName: bankAccount.bankName,
                    accountName: bankAccount.accountName,
                    branch: bankAccount.branch,
                    ifsc: bankAccount.ifsc,
                    isActive: bankAccount.isActive,
                },
            });

            return bankAccount;
        });

        return res.status(200).json({
            success: true,
            message: "Bank account updated successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to update bank account"
        );
    }
}

export async function updateFinanceBankAccountStatus(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const bankAccountId = req.params.id as string;
        const { isActive } = req.body as { isActive: boolean };
        const db = getDatabase();

        const existing = await findBankAccount(
            db,
            context.tenantId,
            bankAccountId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Bank account not found",
            });
        }

        const result = await db.transaction(async (tx) => {
            const [bankAccount] = await tx
                .update(financeBankAccounts)
                .set({ isActive, updatedAt: new Date() })
                .where(
                    and(
                        eq(
                            financeBankAccounts.id,
                            existing.id
                        ),
                        eq(
                            financeBankAccounts.tenantId,
                            context.tenantId
                        )
                    )
                )
                .returning();

            await writeFinanceAudit(tx, context, {
                action: isActive ? "ACTIVATE" : "DEACTIVATE",
                resource: "finance_bank_account",
                resourceId: existing.id,
                oldValues: { isActive: existing.isActive },
                newValues: { isActive },
            });

            return bankAccount;
        });

        return res.status(200).json({
            success: true,
            message: isActive
                ? "Bank account activated"
                : "Bank account deactivated",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to update bank account status"
        );
    }
}
