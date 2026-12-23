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
    financeExpenses,
    financeJournals,
    users,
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
    isSchoolOwner,
    normalizeSearch,
    sendFinanceError,
} from "../services/finance/common.service.js";
import type {
    CreateFinanceExpenseInput,
    UpdateFinanceExpenseInput,
} from "../validators/finance.validator.js";

type ExpenseListQuery = {
    page: number;
    limit: number;
    categoryId?: string;
    approvalStatus?: string;
    status?: string;
    paymentMode?: string;
    fromDate?: string;
    toDate?: string;
    search?: string;
};

function buildExpenseConditions(
    tenantId: string,
    query: ExpenseListQuery
) {
    const conditions = [eq(financeExpenses.tenantId, tenantId)];

    if (query.categoryId) {
        conditions.push(
            eq(financeExpenses.categoryId, query.categoryId)
        );
    }

    if (query.approvalStatus) {
        conditions.push(
            eq(financeExpenses.approvalStatus, query.approvalStatus)
        );
    }

    if (query.status) {
        conditions.push(eq(financeExpenses.status, query.status));
    }

    if (query.paymentMode) {
        conditions.push(
            eq(financeExpenses.paymentMode, query.paymentMode)
        );
    }

    if (query.fromDate) {
        conditions.push(
            gte(financeExpenses.expenseDate, query.fromDate)
        );
    }

    if (query.toDate) {
        conditions.push(lte(financeExpenses.expenseDate, query.toDate));
    }

    const search = normalizeSearch(query.search);

    if (search) {
        const searchCondition = or(
            ilike(financeExpenses.vendorName, search),
            ilike(financeExpenses.invoiceNumber, search),
            ilike(financeExpenses.description, search)
        );

        if (searchCondition) {
            conditions.push(searchCondition);
        }
    }

    return conditions;
}

async function findExpense(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    expenseId: string
) {
    const [expense] = await db
        .select()
        .from(financeExpenses)
        .where(
            and(
                eq(financeExpenses.id, expenseId),
                eq(financeExpenses.tenantId, tenantId)
            )
        )
        .limit(1);

    return expense ?? null;
}

export async function getFinanceExpenses(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const query = res.locals.validatedQuery as ExpenseListQuery;
        const db = getDatabase();
        const conditions = buildExpenseConditions(
            context.tenantId,
            query
        );
        const where = and(...conditions);
        const offset = (query.page - 1) * query.limit;

        const creatorName = sql<string | null>`(
            select ${users.name}
            from ${users}
            where ${users.id} = ${financeExpenses.createdBy}
        )`;
        const approverName = sql<string | null>`(
            select ${users.name}
            from ${users}
            where ${users.id} = ${financeExpenses.approvedBy}
        )`;

        const [[countRow], rows] = await Promise.all([
            db
                .select({ count: sql<number>`count(*)::int` })
                .from(financeExpenses)
                .where(where),
            db
                .select({
                    id: financeExpenses.id,
                    categoryId: financeExpenses.categoryId,
                    categoryName: financeCategories.name,
                    amount: financeExpenses.amount,
                    expenseDate: financeExpenses.expenseDate,
                    paymentMode: financeExpenses.paymentMode,
                    bankAccountId: financeExpenses.bankAccountId,
                    bankName: financeBankAccounts.bankName,
                    accountNumberLast4:
                        financeBankAccounts.accountNumberLast4,
                    vendorName: financeExpenses.vendorName,
                    invoiceNumber: financeExpenses.invoiceNumber,
                    description: financeExpenses.description,
                    receiptKey: financeExpenses.receiptKey,
                    approvalStatus: financeExpenses.approvalStatus,
                    approvedBy: financeExpenses.approvedBy,
                    approverName,
                    approvedAt: financeExpenses.approvedAt,
                    status: financeExpenses.status,
                    journalId: financeExpenses.journalId,
                    voucherNumber: financeJournals.voucherNumber,
                    createdBy: financeExpenses.createdBy,
                    creatorName,
                    createdAt: financeExpenses.createdAt,
                    updatedAt: financeExpenses.updatedAt,
                })
                .from(financeExpenses)
                .leftJoin(
                    financeCategories,
                    and(
                        eq(
                            financeExpenses.categoryId,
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
                            financeExpenses.bankAccountId,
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
                        eq(
                            financeExpenses.journalId,
                            financeJournals.id
                        ),
                        eq(
                            financeJournals.tenantId,
                            context.tenantId
                        )
                    )
                )
                .where(where)
                .orderBy(
                    desc(financeExpenses.expenseDate),
                    desc(financeExpenses.createdAt)
                )
                .limit(query.limit)
                .offset(offset),
        ]);

        return res.status(200).json({
            success: true,
            message: "Finance expenses fetched successfully",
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
            "Failed to fetch Finance expenses"
        );
    }
}

export async function getFinanceExpenseById(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const expenseId = req.params.id as string;
        const db = getDatabase();
        const expense = await findExpense(
            db,
            context.tenantId,
            expenseId
        );

        if (!expense) {
            return res.status(404).json({
                success: false,
                message: "Finance expense not found",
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
                    eq(financeCategories.id, expense.categoryId),
                    eq(financeCategories.tenantId, context.tenantId)
                )
            )
            .limit(1);

        let bankAccount = null;

        if (expense.bankAccountId) {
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
                            expense.bankAccountId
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
            message: "Finance expense fetched successfully",
            data: {
                ...expense,
                category: category ?? null,
                bankAccount,
            },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to fetch Finance expense"
        );
    }
}

export async function createFinanceExpense(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const body = req.body as CreateFinanceExpenseInput;
        const db = getDatabase();

        if (body.paymentMode === "CASH" && body.bankAccountId) {
            throw new FinancePostingError(
                "Cash expenses cannot be linked to a bank account",
                400
            );
        }

        const result = await db.transaction(async (tx) => {
            await getCategoryAccount(
                tx,
                context.tenantId,
                body.categoryId,
                "EXPENSE"
            );

            const settlement = await getSettlementAccount(
                tx,
                context.tenantId,
                {
                    bankAccountId: body.bankAccountId,
                    paymentMode: body.paymentMode,
                }
            );

            const [expense] = await tx
                .insert(financeExpenses)
                .values({
                    tenantId: context.tenantId,
                    categoryId: body.categoryId,
                    amount: body.amount,
                    expenseDate: body.expenseDate,
                    paymentMode: body.paymentMode,
                    bankAccountId:
                        body.bankAccountId ??
                        settlement.bankAccountId ??
                        null,
                    vendorName: body.vendorName ?? null,
                    invoiceNumber: body.invoiceNumber ?? null,
                    description: body.description ?? null,
                    receiptKey: body.receiptKey ?? null,
                    approvalStatus: "PENDING",
                    approvedBy: null,
                    approvedAt: null,
                    status: "DRAFT",
                    journalId: null,
                    createdBy: context.userId,
                })
                .returning();

            if (!expense) {
                throw new FinancePostingError(
                    "Failed to create Finance expense",
                    500
                );
            }

            await writeFinanceAudit(tx, context, {
                action: "CREATE",
                resource: "finance_expense",
                resourceId: expense.id,
                newValues: {
                    categoryId: expense.categoryId,
                    amount: expense.amount,
                    expenseDate: expense.expenseDate,
                    paymentMode: expense.paymentMode,
                    vendorName: expense.vendorName,
                    invoiceNumber: expense.invoiceNumber,
                    approvalStatus: expense.approvalStatus,
                    status: expense.status,
                },
            });

            return expense;
        });

        return res.status(201).json({
            success: true,
            message:
                "Finance expense submitted for approval successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to submit Finance expense"
        );
    }
}

export async function updateFinanceExpense(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const expenseId = req.params.id as string;
        const body = req.body as UpdateFinanceExpenseInput;
        const db = getDatabase();
        const existing = await findExpense(
            db,
            context.tenantId,
            expenseId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Finance expense not found",
            });
        }

        const owner = await isSchoolOwner(
            context.tenantId,
            context.userId
        );

        if (!owner && existing.createdBy !== context.userId) {
            return res.status(403).json({
                success: false,
                message:
                    "You can only edit expenses that you submitted",
            });
        }

        if (
            existing.status !== "DRAFT" ||
            existing.approvalStatus !== "PENDING"
        ) {
            throw new FinancePostingError(
                "Only pending, unposted expenses can be edited",
                409
            );
        }

        const nextPaymentMode =
            body.paymentMode ?? existing.paymentMode;
        const nextBankAccountId =
            body.bankAccountId === undefined
                ? existing.bankAccountId
                : body.bankAccountId;

        if (nextPaymentMode === "CASH" && nextBankAccountId) {
            throw new FinancePostingError(
                "Cash expenses cannot be linked to a bank account",
                400
            );
        }

        const result = await db.transaction(async (tx) => {
            const categoryId =
                body.categoryId ?? existing.categoryId;
            const paymentMode =
                body.paymentMode ?? existing.paymentMode;
            const bankAccountId =
                body.bankAccountId === undefined
                    ? existing.bankAccountId
                    : body.bankAccountId;

            await getCategoryAccount(
                tx,
                context.tenantId,
                categoryId,
                "EXPENSE"
            );

            const settlement = await getSettlementAccount(
                tx,
                context.tenantId,
                {
                    bankAccountId,
                    paymentMode,
                }
            );

            const [expense] = await tx
                .update(financeExpenses)
                .set({
                    categoryId,
                    amount: body.amount ?? existing.amount,
                    expenseDate:
                        body.expenseDate ?? existing.expenseDate,
                    paymentMode,
                    bankAccountId:
                        bankAccountId ??
                        settlement.bankAccountId ??
                        null,
                    vendorName:
                        body.vendorName === undefined
                            ? existing.vendorName
                            : body.vendorName,
                    invoiceNumber:
                        body.invoiceNumber === undefined
                            ? existing.invoiceNumber
                            : body.invoiceNumber,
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
                        eq(financeExpenses.id, existing.id),
                        eq(
                            financeExpenses.tenantId,
                            context.tenantId
                        )
                    )
                )
                .returning();

            await writeFinanceAudit(tx, context, {
                action: "UPDATE",
                resource: "finance_expense",
                resourceId: existing.id,
                oldValues: {
                    categoryId: existing.categoryId,
                    amount: existing.amount,
                    expenseDate: existing.expenseDate,
                    paymentMode: existing.paymentMode,
                    bankAccountId: existing.bankAccountId,
                    vendorName: existing.vendorName,
                    invoiceNumber: existing.invoiceNumber,
                    description: existing.description,
                },
                newValues: {
                    categoryId: expense.categoryId,
                    amount: expense.amount,
                    expenseDate: expense.expenseDate,
                    paymentMode: expense.paymentMode,
                    bankAccountId: expense.bankAccountId,
                    vendorName: expense.vendorName,
                    invoiceNumber: expense.invoiceNumber,
                    description: expense.description,
                },
            });

            return expense;
        });

        return res.status(200).json({
            success: true,
            message: "Finance expense updated successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to update Finance expense"
        );
    }
}

export async function approveFinanceExpense(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const expenseId = req.params.id as string;
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [expense] = await tx
                .select()
                .from(financeExpenses)
                .where(
                    and(
                        eq(financeExpenses.id, expenseId),
                        eq(
                            financeExpenses.tenantId,
                            context.tenantId
                        )
                    )
                )
                .limit(1)
                .for("update");

            if (!expense) {
                throw new FinancePostingError(
                    "Finance expense not found",
                    404
                );
            }

            if (expense.createdBy === context.userId) {
                throw new FinancePostingError(
                    "You cannot approve an expense that you submitted",
                    403
                );
            }

            if (expense.approvalStatus === "APPROVED") {
                return expense;
            }

            if (expense.approvalStatus === "REJECTED") {
                throw new FinancePostingError(
                    "Rejected expenses cannot be approved",
                    409
                );
            }

            if (expense.status !== "DRAFT") {
                throw new FinancePostingError(
                    "Only draft expenses can be approved",
                    409
                );
            }

            const [updated] = await tx
                .update(financeExpenses)
                .set({
                    approvalStatus: "APPROVED",
                    approvedBy: context.userId,
                    approvedAt: new Date(),
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(financeExpenses.id, expense.id),
                        eq(
                            financeExpenses.tenantId,
                            context.tenantId
                        )
                    )
                )
                .returning();

            await writeFinanceAudit(tx, context, {
                action: "APPROVE",
                resource: "finance_expense",
                resourceId: expense.id,
                oldValues: {
                    approvalStatus: expense.approvalStatus,
                },
                newValues: {
                    approvalStatus: "APPROVED",
                    approvedBy: context.userId,
                },
            });

            return updated;
        });

        return res.status(200).json({
            success: true,
            message: "Finance expense approved successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to approve Finance expense"
        );
    }
}

export async function rejectFinanceExpense(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const expenseId = req.params.id as string;
        const reason =
            typeof req.body?.reason === "string"
                ? req.body.reason.trim() || null
                : null;
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [expense] = await tx
                .select()
                .from(financeExpenses)
                .where(
                    and(
                        eq(financeExpenses.id, expenseId),
                        eq(
                            financeExpenses.tenantId,
                            context.tenantId
                        )
                    )
                )
                .limit(1)
                .for("update");

            if (!expense) {
                throw new FinancePostingError(
                    "Finance expense not found",
                    404
                );
            }

            if (expense.approvalStatus === "REJECTED") {
                return expense;
            }

            if (
                expense.approvalStatus !== "PENDING" ||
                expense.status !== "DRAFT"
            ) {
                throw new FinancePostingError(
                    "Only pending, unposted expenses can be rejected",
                    409
                );
            }

            const [updated] = await tx
                .update(financeExpenses)
                .set({
                    approvalStatus: "REJECTED",
                    approvedBy: context.userId,
                    approvedAt: new Date(),
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(financeExpenses.id, expense.id),
                        eq(
                            financeExpenses.tenantId,
                            context.tenantId
                        )
                    )
                )
                .returning();

            await writeFinanceAudit(tx, context, {
                action: "REJECT",
                resource: "finance_expense",
                resourceId: expense.id,
                oldValues: {
                    approvalStatus: expense.approvalStatus,
                },
                newValues: {
                    approvalStatus: "REJECTED",
                    approvedBy: context.userId,
                    reason,
                },
            });

            return updated;
        });

        return res.status(200).json({
            success: true,
            message: "Finance expense rejected",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to reject Finance expense"
        );
    }
}

export async function postFinanceExpense(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const expenseId = req.params.id as string;
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [expense] = await tx
                .select()
                .from(financeExpenses)
                .where(
                    and(
                        eq(financeExpenses.id, expenseId),
                        eq(
                            financeExpenses.tenantId,
                            context.tenantId
                        )
                    )
                )
                .limit(1)
                .for("update");

            if (!expense) {
                throw new FinancePostingError(
                    "Finance expense not found",
                    404
                );
            }

            if (expense.status === "POSTED") {
                throw new FinancePostingError(
                    "Finance expense has already been posted",
                    409
                );
            }

            if (expense.status !== "DRAFT") {
                throw new FinancePostingError(
                    "Only draft expenses can be posted",
                    409
                );
            }

            if (expense.approvalStatus !== "APPROVED") {
                throw new FinancePostingError(
                    "Expense must be approved before posting",
                    409
                );
            }

            const [existingJournal] = await tx
                .select({ id: financeJournals.id })
                .from(financeJournals)
                .where(
                    and(
                        eq(
                            financeJournals.tenantId,
                            context.tenantId
                        ),
                        eq(
                            financeJournals.referenceType,
                            "EXPENSE"
                        ),
                        eq(
                            financeJournals.referenceId,
                            expense.id
                        )
                    )
                )
                .limit(1);

            if (existingJournal) {
                throw new FinancePostingError(
                    "A journal already exists for this expense",
                    409
                );
            }

            const category = await getCategoryAccount(
                tx,
                context.tenantId,
                expense.categoryId,
                "EXPENSE"
            );

            const settlement = await getSettlementAccount(
                tx,
                context.tenantId,
                {
                    bankAccountId: expense.bankAccountId,
                    paymentMode: expense.paymentMode,
                }
            );

            const { journal } = await postJournal(tx, {
                tenantId: context.tenantId,
                userId: context.userId,
                voucherType: "PAYMENT",
                entryDate: expense.expenseDate,
                narration:
                    expense.description ??
                    `Expense - ${category.categoryName}`,
                referenceType: "EXPENSE",
                referenceId: expense.id,
                lines: [
                    {
                        accountId: category.accountId,
                        debit: expense.amount,
                        description: category.categoryName,
                    },
                    {
                        accountId: settlement.accountId,
                        credit: expense.amount,
                        description:
                            expense.vendorName ??
                            `Expense payment - ${category.categoryName}`,
                    },
                ],
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
            });

            const [updatedExpense] = await tx
                .update(financeExpenses)
                .set({
                    status: "POSTED",
                    journalId: journal.id,
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(financeExpenses.id, expense.id),
                        eq(
                            financeExpenses.tenantId,
                            context.tenantId
                        )
                    )
                )
                .returning();

            if (settlement.bankAccountId) {
                await tx.insert(financeBankTransactions).values({
                    tenantId: context.tenantId,
                    bankAccountId: settlement.bankAccountId,
                    transactionDate: expense.expenseDate,
                    type: "WITHDRAWAL",
                    amount: expense.amount,
                    reference: expense.invoiceNumber ?? null,
                    description:
                        expense.description ??
                        `Expense - ${category.categoryName}`,
                    journalId: journal.id,
                    createdBy: context.userId,
                });
            }

            await writeFinanceAudit(tx, context, {
                action: "POST",
                resource: "finance_expense",
                resourceId: expense.id,
                oldValues: { status: expense.status },
                newValues: {
                    status: "POSTED",
                    journalId: journal.id,
                    voucherNumber: journal.voucherNumber,
                },
            });

            return {
                expense: updatedExpense,
                journal,
            };
        });

        return res.status(200).json({
            success: true,
            message: "Finance expense posted successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to post Finance expense"
        );
    }
}

export async function reverseFinanceExpense(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const expenseId = req.params.id as string;
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [expense] = await tx
                .select()
                .from(financeExpenses)
                .where(
                    and(
                        eq(financeExpenses.id, expenseId),
                        eq(
                            financeExpenses.tenantId,
                            context.tenantId
                        )
                    )
                )
                .limit(1)
                .for("update");

            if (!expense) {
                throw new FinancePostingError(
                    "Finance expense not found",
                    404
                );
            }

            if (expense.status === "REVERSED") {
                throw new FinancePostingError(
                    "Finance expense has already been reversed",
                    409
                );
            }

            if (expense.status !== "POSTED" || !expense.journalId) {
                throw new FinancePostingError(
                    "Only posted expenses with a journal can be reversed",
                    409
                );
            }

            const reversal = await reverseJournal(tx, {
                tenantId: context.tenantId,
                userId: context.userId,
                journalId: expense.journalId,
                narration:
                    (req.body?.narration as string | undefined) ??
                    `Reversal of expense ${expense.invoiceNumber ?? expense.id}`,
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
            });

            await tx
                .update(financeExpenses)
                .set({ status: "REVERSED", updatedAt: new Date() })
                .where(
                    and(
                        eq(financeExpenses.id, expense.id),
                        eq(
                            financeExpenses.tenantId,
                            context.tenantId
                        )
                    )
                );

            if (expense.bankAccountId) {
                await tx.insert(financeBankTransactions).values({
                    tenantId: context.tenantId,
                    bankAccountId: expense.bankAccountId,
                    transactionDate: reversal.journal.entryDate,
                    type: "DEPOSIT",
                    amount: expense.amount,
                    reference: expense.invoiceNumber ?? null,
                    description: `Reversal of expense ${expense.invoiceNumber ?? expense.id}`,
                    journalId: reversal.journal.id,
                    createdBy: context.userId,
                });
            }

            await writeFinanceAudit(tx, context, {
                action: "REVERSE",
                resource: "finance_expense",
                resourceId: expense.id,
                oldValues: {
                    status: expense.status,
                    journalId: expense.journalId,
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
            message: "Finance expense reversed successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to reverse Finance expense"
        );
    }
}
