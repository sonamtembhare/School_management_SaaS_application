import type { Request, Response } from "express";
import {
    and,
    asc,
    desc,
    eq,
    gte,
    ilike,
    isNotNull,
    isNull,
    lte,
    or,
    sql,
} from "drizzle-orm";

import {
    financeBankAccounts,
    financeBankTransactions,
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
import type { CreateFinanceBankTransactionInput } from "../validators/finance.validator.js";

type BankTransactionListQuery = {
    page: number;
    limit: number;
    bankAccountId?: string;
    type?: string;
    isReconciled?: boolean;
    fromDate?: string;
    toDate?: string;
    search?: string;
};

async function findActiveBankAccount(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    bankAccountId: string
) {
    const [bankAccount] = await db
        .select({
            id: financeBankAccounts.id,
            isActive: financeBankAccounts.isActive,
        })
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

    if (!bankAccount.isActive) {
        throw new FinancePostingError(
            "Bank account is inactive",
            409
        );
    }

    return bankAccount;
}

export async function getFinanceBankTransactions(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const query =
            res.locals.validatedQuery as BankTransactionListQuery;
        const db = getDatabase();
        const conditions = [
            eq(financeBankTransactions.tenantId, context.tenantId),
        ];

        if (query.bankAccountId) {
            conditions.push(
                eq(
                    financeBankTransactions.bankAccountId,
                    query.bankAccountId
                )
            );
        }

        if (query.type) {
            conditions.push(
                eq(financeBankTransactions.type, query.type)
            );
        }

        if (query.isReconciled === true) {
            conditions.push(
                isNotNull(financeBankTransactions.reconciliationId)
            );
        } else if (query.isReconciled === false) {
            conditions.push(
                isNull(financeBankTransactions.reconciliationId)
            );
        }

        if (query.fromDate) {
            conditions.push(
                gte(
                    financeBankTransactions.transactionDate,
                    query.fromDate
                )
            );
        }

        if (query.toDate) {
            conditions.push(
                lte(
                    financeBankTransactions.transactionDate,
                    query.toDate
                )
            );
        }

        const search = normalizeSearch(query.search);

        if (search) {
            const searchCondition = or(
                ilike(financeBankTransactions.reference, search),
                ilike(financeBankTransactions.description, search)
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
                .from(financeBankTransactions)
                .where(where),
            db
                .select({
                    id: financeBankTransactions.id,
                    bankAccountId:
                        financeBankTransactions.bankAccountId,
                    bankName: financeBankAccounts.bankName,
                    accountNumberLast4:
                        financeBankAccounts.accountNumberLast4,
                    transactionDate:
                        financeBankTransactions.transactionDate,
                    type: financeBankTransactions.type,
                    amount: financeBankTransactions.amount,
                    reference: financeBankTransactions.reference,
                    description:
                        financeBankTransactions.description,
                    transferGroupId:
                        financeBankTransactions.transferGroupId,
                    reconciliationId:
                        financeBankTransactions.reconciliationId,
                    journalId: financeBankTransactions.journalId,
                    createdBy: financeBankTransactions.createdBy,
                    createdAt: financeBankTransactions.createdAt,
                })
                .from(financeBankTransactions)
                .innerJoin(
                    financeBankAccounts,
                    and(
                        eq(
                            financeBankTransactions.bankAccountId,
                            financeBankAccounts.id
                        ),
                        eq(
                            financeBankAccounts.tenantId,
                            context.tenantId
                        )
                    )
                )
                .where(where)
                .orderBy(
                    desc(financeBankTransactions.transactionDate),
                    desc(financeBankTransactions.createdAt)
                )
                .limit(query.limit)
                .offset(offset),
        ]);

        return res.status(200).json({
            success: true,
            message: "Bank transactions fetched successfully",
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
            "Failed to fetch bank transactions"
        );
    }
}

export async function createFinanceBankTransaction(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const body = req.body as CreateFinanceBankTransactionInput;
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            await findActiveBankAccount(
                tx as unknown as ReturnType<typeof getDatabase>,
                context.tenantId,
                body.bankAccountId
            );

            const [transaction] = await tx
                .insert(financeBankTransactions)
                .values({
                    tenantId: context.tenantId,
                    bankAccountId: body.bankAccountId,
                    transactionDate: body.transactionDate,
                    type: body.type,
                    amount: body.amount,
                    reference: body.reference ?? null,
                    description: body.description ?? null,
                    createdBy: context.userId,
                })
                .returning();

            if (!transaction) {
                throw new FinancePostingError(
                    "Failed to create bank transaction",
                    500
                );
            }

            await writeFinanceAudit(tx, context, {
                action: "CREATE",
                resource: "finance_bank_transaction",
                resourceId: transaction.id,
                newValues: {
                    bankAccountId: transaction.bankAccountId,
                    transactionDate: transaction.transactionDate,
                    type: transaction.type,
                    amount: transaction.amount,
                    reference: transaction.reference,
                },
            });

            return transaction;
        });

        return res.status(201).json({
            success: true,
            message: "Bank transaction recorded successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to record bank transaction"
        );
    }
}
