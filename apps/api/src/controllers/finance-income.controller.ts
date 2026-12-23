import type { Request, Response } from "express";
import {
    and,
    desc,
    eq,
    gte,
    ilike,
    lte,
    or,
    sql,
} from "drizzle-orm";

import {
    financeBankAccounts,
    financeBankTransactions,
    financeCategories,
    financeIncome,
    financeJournals,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import { writeFinanceAudit } from "../services/finance/audit.service.js";
import {
    FinancePostingError,
    postJournal,
    reverseJournal,
} from "../services/finance/posting.service.js";
import {
    getCategoryAccount,
    getFinanceContext,
    getPaginationMeta,
    getSettlementAccount,
    normalizeSearch,
    sendFinanceError,
} from "../services/finance/common.service.js";
import {
    parseMoneyToMinorUnits,
} from "../utils/money.utils.js";
import type {
    CreateFinanceIncomeInput,
    UpdateFinanceIncomeInput,
} from "../validators/finance.validator.js";

type IncomeListQuery = {
    page: number;
    limit: number;
    categoryId?: string;
    status?: string;
    paymentMode?: string;
    fromDate?: string;
    toDate?: string;
    search?: string;
};

function buildIncomeConditions(
    tenantId: string,
    query: IncomeListQuery
) {
    const conditions = [eq(financeIncome.tenantId, tenantId)];

    if (query.categoryId) {
        conditions.push(eq(financeIncome.categoryId, query.categoryId));
    }

    if (query.status) {
        conditions.push(eq(financeIncome.status, query.status));
    }

    if (query.paymentMode) {
        conditions.push(
            eq(financeIncome.paymentMode, query.paymentMode)
        );
    }

    if (query.fromDate) {
        conditions.push(gte(financeIncome.incomeDate, query.fromDate));
    }

    if (query.toDate) {
        conditions.push(lte(financeIncome.incomeDate, query.toDate));
    }

    const search = normalizeSearch(query.search);

    if (search) {
        const searchCondition = or(
            ilike(financeIncome.referenceNumber, search),
            ilike(financeIncome.description, search)
        );

        if (searchCondition) {
            conditions.push(searchCondition);
        }
    }

    return conditions;
}

async function findIncome(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    incomeId: string
) {
    const [income] = await db
        .select()
        .from(financeIncome)
        .where(
            and(
                eq(financeIncome.id, incomeId),
                eq(financeIncome.tenantId, tenantId)
            )
        )
        .limit(1);

    return income ?? null;
}

function incomeFinancialFieldsChanged(
    existing: typeof financeIncome.$inferSelect,
    body: UpdateFinanceIncomeInput
): boolean {
    if (body.categoryId && body.categoryId !== existing.categoryId) {
        return true;
    }

    if (body.amount) {
        const existingMinor =
            parseMoneyToMinorUnits(existing.amount) ?? -1n;
        const nextMinor = parseMoneyToMinorUnits(body.amount) ?? -2n;

        if (existingMinor !== nextMinor) {
            return true;
        }
    }

    if (body.incomeDate && body.incomeDate !== existing.incomeDate) {
        return true;
    }

    if (
        body.paymentMode &&
        body.paymentMode !== existing.paymentMode
    ) {
        return true;
    }

    if (
        body.bankAccountId !== undefined &&
        body.bankAccountId !== existing.bankAccountId
    ) {
        return true;
    }

    return false;
}

export async function getFinanceIncome(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const query = res.locals.validatedQuery as IncomeListQuery;
        const db = getDatabase();
        const conditions = buildIncomeConditions(
            context.tenantId,
            query
        );
        const where = and(...conditions);
        const offset = (query.page - 1) * query.limit;

        const [[countRow], rows] = await Promise.all([
            db
                .select({ count: sql<number>`count(*)::int` })
                .from(financeIncome)
                .where(where),
            db
                .select({
                    id: financeIncome.id,
                    categoryId: financeIncome.categoryId,
                    categoryName: financeCategories.name,
                    amount: financeIncome.amount,
                    incomeDate: financeIncome.incomeDate,
                    paymentMode: financeIncome.paymentMode,
                    bankAccountId: financeIncome.bankAccountId,
                    bankName: financeBankAccounts.bankName,
                    accountNumberLast4:
                        financeBankAccounts.accountNumberLast4,
                    referenceNumber: financeIncome.referenceNumber,
                    description: financeIncome.description,
                    receiptKey: financeIncome.receiptKey,
                    status: financeIncome.status,
                    journalId: financeIncome.journalId,
                    voucherNumber: financeJournals.voucherNumber,
                    createdBy: financeIncome.createdBy,
                    createdAt: financeIncome.createdAt,
                    updatedAt: financeIncome.updatedAt,
                })
                .from(financeIncome)
                .leftJoin(
                    financeCategories,
                    and(
                        eq(
                            financeIncome.categoryId,
                            financeCategories.id
                        ),
                        eq(
                            financeCategories.tenantId,
                            context.tenantId
                        )
                    )
                )
                .leftJoin(
                    financeBankAccounts,
                    and(
                        eq(
                            financeIncome.bankAccountId,
                            financeBankAccounts.id
                        ),
                        eq(
                            financeBankAccounts.tenantId,
                            context.tenantId
                        )
                    )
                )
                .leftJoin(
                    financeJournals,
                    and(
                        eq(financeIncome.journalId, financeJournals.id),
                        eq(
                            financeJournals.tenantId,
                            context.tenantId
                        )
                    )
                )
                .where(where)
                .orderBy(
                    desc(financeIncome.incomeDate),
                    desc(financeIncome.createdAt)
                )
                .limit(query.limit)
                .offset(offset),
        ]);

        return res.status(200).json({
            success: true,
            message: "Finance income fetched successfully",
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
            "Failed to fetch Finance income"
        );
    }
}

export async function getFinanceIncomeById(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const incomeId = req.params.id as string;
        const db = getDatabase();
        const income = await findIncome(
            db,
            context.tenantId,
            incomeId
        );

        if (!income) {
            return res.status(404).json({
                success: false,
                message: "Finance income not found",
            });
        }

        const [category] = await db
            .select({
                id: financeCategories.id,
                name: financeCategories.name,
                kind: financeCategories.kind,
            })
            .from(financeCategories)
            .where(
                and(
                    eq(financeCategories.id, income.categoryId),
                    eq(financeCategories.tenantId, context.tenantId)
                )
            )
            .limit(1);

        let bankAccount = null;

        if (income.bankAccountId) {
            const [row] = await db
                .select({
                    id: financeBankAccounts.id,
                    bankName: financeBankAccounts.bankName,
                    accountName: financeBankAccounts.accountName,
                    accountNumberLast4:
                        financeBankAccounts.accountNumberLast4,
                    branch: financeBankAccounts.branch,
                    ifsc: financeBankAccounts.ifsc,
                })
                .from(financeBankAccounts)
                .where(
                    and(
                        eq(
                            financeBankAccounts.id,
                            income.bankAccountId
                        ),
                        eq(
                            financeBankAccounts.tenantId,
                            context.tenantId
                        )
                    )
                )
                .limit(1);

            bankAccount = row ?? null;
        }

        return res.status(200).json({
            success: true,
            message: "Finance income fetched successfully",
            data: {
                ...income,
                category: category ?? null,
                bankAccount,
            },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to fetch Finance income"
        );
    }
}

export async function createFinanceIncome(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const body = req.body as CreateFinanceIncomeInput;
        const db = getDatabase();

        if (body.paymentMode === "CASH" && body.bankAccountId) {
            throw new FinancePostingError(
                "Cash income cannot be linked to a bank account",
                400
            );
        }

        const result = await db.transaction(async (tx) => {
            const category = await getCategoryAccount(
                tx,
                context.tenantId,
                body.categoryId,
                "INCOME"
            );

            const settlement = await getSettlementAccount(
                tx,
                context.tenantId,
                {
                    bankAccountId: body.bankAccountId,
                    paymentMode: body.paymentMode,
                }
            );

            const [income] = await tx
                .insert(financeIncome)
                .values({
                    tenantId: context.tenantId,
                    categoryId: body.categoryId,
                    amount: body.amount,
                    incomeDate: body.incomeDate,
                    paymentMode: body.paymentMode,
                    bankAccountId: body.bankAccountId ?? null,
                    referenceNumber: body.referenceNumber ?? null,
                    description: body.description ?? null,
                    receiptKey: body.receiptKey ?? null,
                    status: "POSTED",
                    journalId: null,
                    createdBy: context.userId,
                })
                .returning();

            if (!income) {
                throw new FinancePostingError(
                    "Failed to create Finance income",
                    500
                );
            }

            const { journal } = await postJournal(tx, {
                tenantId: context.tenantId,
                userId: context.userId,
                voucherType: "RECEIPT",
                entryDate: body.incomeDate,
                narration:
                    body.description ??
                    `Income - ${category.categoryName}`,
                referenceType: "INCOME",
                referenceId: income.id,
                lines: [
                    {
                        accountId: settlement.accountId,
                        debit: body.amount,
                        description:
                            body.description ??
                            `Income - ${category.categoryName}`,
                    },
                    {
                        accountId: category.accountId,
                        credit: body.amount,
                        description: category.categoryName,
                    },
                ],
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
            });

            const [updatedIncome] = await tx
                .update(financeIncome)
                .set({ journalId: journal.id, updatedAt: new Date() })
                .where(
                    and(
                        eq(financeIncome.id, income.id),
                        eq(financeIncome.tenantId, context.tenantId)
                    )
                )
                .returning();

            if (settlement.bankAccountId) {
                await tx.insert(financeBankTransactions).values({
                    tenantId: context.tenantId,
                    bankAccountId: settlement.bankAccountId,
                    transactionDate: body.incomeDate,
                    type: "DEPOSIT",
                    amount: body.amount,
                    reference: body.referenceNumber ?? null,
                    description:
                        body.description ??
                        `Income - ${category.categoryName}`,
                    journalId: journal.id,
                    createdBy: context.userId,
                });
            }

            await writeFinanceAudit(tx, context, {
                action: "CREATE",
                resource: "finance_income",
                resourceId: income.id,
                newValues: {
                    categoryId: income.categoryId,
                    amount: income.amount,
                    incomeDate: income.incomeDate,
                    paymentMode: income.paymentMode,
                    bankAccountId: income.bankAccountId,
                    journalId: journal.id,
                    voucherNumber: journal.voucherNumber,
                },
            });

            return {
                income: updatedIncome ?? income,
                journal,
            };
        });

        return res.status(201).json({
            success: true,
            message: "Finance income recorded successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to record Finance income"
        );
    }
}

export async function updateFinanceIncome(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const incomeId = req.params.id as string;
        const body = req.body as UpdateFinanceIncomeInput;
        const db = getDatabase();
        const existing = await findIncome(
            db,
            context.tenantId,
            incomeId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Finance income not found",
            });
        }

        if (existing.status !== "POSTED") {
            throw new FinancePostingError(
                "Only posted Finance income can be updated",
                409
            );
        }

        if (incomeFinancialFieldsChanged(existing, body)) {
            throw new FinancePostingError(
                "Posted income amounts, dates, payment details and categories are immutable. Reverse the income and record a corrected entry instead.",
                409
            );
        }

        const result = await db.transaction(async (tx) => {
            const [income] = await tx
                .update(financeIncome)
                .set({
                    referenceNumber:
                        body.referenceNumber === undefined
                            ? existing.referenceNumber
                            : body.referenceNumber,
                    description:
                        body.description === undefined
                            ? existing.description
                            : body.description,
                    receiptKey:
                        body.receiptKey === undefined
                            ? existing.receiptKey
                            : body.receiptKey,
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(financeIncome.id, existing.id),
                        eq(financeIncome.tenantId, context.tenantId)
                    )
                )
                .returning();

            await writeFinanceAudit(tx, context, {
                action: "UPDATE",
                resource: "finance_income",
                resourceId: existing.id,
                oldValues: {
                    referenceNumber: existing.referenceNumber,
                    description: existing.description,
                    receiptKey: existing.receiptKey,
                },
                newValues: {
                    referenceNumber: income.referenceNumber,
                    description: income.description,
                    receiptKey: income.receiptKey,
                },
            });

            return income;
        });

        return res.status(200).json({
            success: true,
            message: "Finance income updated successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to update Finance income"
        );
    }
}

export async function reverseFinanceIncome(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const incomeId = req.params.id as string;
        const db = getDatabase();
        const existing = await findIncome(
            db,
            context.tenantId,
            incomeId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Finance income not found",
            });
        }

        if (existing.status === "REVERSED") {
            throw new FinancePostingError(
                "Finance income has already been reversed",
                409
            );
        }

        if (existing.status !== "POSTED" || !existing.journalId) {
            throw new FinancePostingError(
                "Only posted Finance income with a journal can be reversed",
                409
            );
        }

        const result = await db.transaction(async (tx) => {
            const reversal = await reverseJournal(tx, {
                tenantId: context.tenantId,
                userId: context.userId,
                journalId: existing.journalId as string,
                narration:
                    (req.body?.narration as string | undefined) ??
                    `Reversal of income ${existing.referenceNumber ?? existing.id}`,
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
            });

            await tx
                .update(financeIncome)
                .set({ status: "REVERSED", updatedAt: new Date() })
                .where(
                    and(
                        eq(financeIncome.id, existing.id),
                        eq(financeIncome.tenantId, context.tenantId)
                    )
                );

            if (existing.bankAccountId) {
                await tx.insert(financeBankTransactions).values({
                    tenantId: context.tenantId,
                    bankAccountId: existing.bankAccountId,
                    transactionDate: reversal.journal.entryDate,
                    type: "WITHDRAWAL",
                    amount: existing.amount,
                    reference: existing.referenceNumber ?? null,
                    description: `Reversal of income ${existing.referenceNumber ?? existing.id}`,
                    journalId: reversal.journal.id,
                    createdBy: context.userId,
                });
            }

            await writeFinanceAudit(tx, context, {
                action: "REVERSE",
                resource: "finance_income",
                resourceId: existing.id,
                oldValues: {
                    status: existing.status,
                    journalId: existing.journalId,
                },
                newValues: {
                    status: "REVERSED",
                    reversalJournalId: reversal.journal.id,
                },
            });

            return reversal;
        });

        return res.status(200).json({
            success: true,
            message: "Finance income reversed successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to reverse Finance income"
        );
    }
}
