import type { Request, Response } from "express";
import {
    and,
    asc,
    desc,
    eq,
    gte,
    inArray,
    isNull,
    lte,
    sql,
} from "drizzle-orm";

import {
    financeBankAccounts,
    financeBankReconciliations,
    financeBankTransactions,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import { writeFinanceAudit } from "../services/finance/audit.service.js";
import { FinancePostingError } from "../services/finance/posting.service.js";
import {
    getBankBookBalance,
    getFinanceContext,
    getPaginationMeta,
    sendFinanceError,
} from "../services/finance/common.service.js";
import {
    minorUnitsToDecimalString,
    parseMoneyToMinorUnits,
} from "../utils/money.utils.js";
import type { CreateFinanceReconciliationInput } from "../validators/finance.validator.js";

type ReconciliationListQuery = {
    page: number;
    limit: number;
    bankAccountId?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
};

export async function getFinanceReconciliations(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const query =
            res.locals.validatedQuery as ReconciliationListQuery;
        const db = getDatabase();
        const conditions = [
            eq(
                financeBankReconciliations.tenantId,
                context.tenantId
            ),
        ];

        if (query.bankAccountId) {
            conditions.push(
                eq(
                    financeBankReconciliations.bankAccountId,
                    query.bankAccountId
                )
            );
        }

        if (query.status) {
            conditions.push(
                eq(financeBankReconciliations.status, query.status)
            );
        }

        if (query.fromDate) {
            conditions.push(
                gte(
                    financeBankReconciliations.statementDate,
                    query.fromDate
                )
            );
        }

        if (query.toDate) {
            conditions.push(
                lte(
                    financeBankReconciliations.statementDate,
                    query.toDate
                )
            );
        }

        const where = and(...conditions);
        const offset = (query.page - 1) * query.limit;

        const [[countRow], rows] = await Promise.all([
            db
                .select({ count: sql<number>`count(*)::int` })
                .from(financeBankReconciliations)
                .where(where),
            db
                .select({
                    id: financeBankReconciliations.id,
                    bankAccountId:
                        financeBankReconciliations.bankAccountId,
                    bankName: financeBankAccounts.bankName,
                    accountNumberLast4:
                        financeBankAccounts.accountNumberLast4,
                    statementDate:
                        financeBankReconciliations.statementDate,
                    statementBalance:
                        financeBankReconciliations.statementBalance,
                    bookBalance:
                        financeBankReconciliations.bookBalance,
                    difference: financeBankReconciliations.difference,
                    status: financeBankReconciliations.status,
                    notes: financeBankReconciliations.notes,
                    reconciledBy:
                        financeBankReconciliations.reconciledBy,
                    reconciledAt:
                        financeBankReconciliations.reconciledAt,
                    createdAt: financeBankReconciliations.createdAt,
                    transactionCount: sql<number>`(
                        select count(*)::int
                        from ${financeBankTransactions}
                        where ${financeBankTransactions.reconciliationId} = ${financeBankReconciliations.id}
                          and ${financeBankTransactions.tenantId} = ${context.tenantId}
                    )`,
                })
                .from(financeBankReconciliations)
                .innerJoin(
                    financeBankAccounts,
                    and(
                        eq(
                            financeBankReconciliations.bankAccountId,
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
                    desc(financeBankReconciliations.statementDate),
                    desc(financeBankReconciliations.createdAt)
                )
                .limit(query.limit)
                .offset(offset),
        ]);

        return res.status(200).json({
            success: true,
            message: "Bank reconciliations fetched successfully",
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
            "Failed to fetch bank reconciliations"
        );
    }
}

export async function getFinanceReconciliationById(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const db = getDatabase();

        const [reconciliation] = await db
            .select()
            .from(financeBankReconciliations)
            .where(
                and(
                    eq(
                        financeBankReconciliations.id,
                        req.params.id as string
                    ),
                    eq(
                        financeBankReconciliations.tenantId,
                        context.tenantId
                    )
                )
            )
            .limit(1);

        if (!reconciliation) {
            return res.status(404).json({
                success: false,
                message: "Bank reconciliation not found",
            });
        }

        const transactions = await db
            .select({
                id: financeBankTransactions.id,
                transactionDate:
                    financeBankTransactions.transactionDate,
                type: financeBankTransactions.type,
                amount: financeBankTransactions.amount,
                reference: financeBankTransactions.reference,
                description: financeBankTransactions.description,
                journalId: financeBankTransactions.journalId,
            })
            .from(financeBankTransactions)
            .where(
                and(
                    eq(
                        financeBankTransactions.tenantId,
                        context.tenantId
                    ),
                    eq(
                        financeBankTransactions.reconciliationId,
                        reconciliation.id
                    )
                )
            )
            .orderBy(
                asc(financeBankTransactions.transactionDate),
                asc(financeBankTransactions.createdAt)
            );

        return res.status(200).json({
            success: true,
            message: "Bank reconciliation fetched successfully",
            data: {
                ...reconciliation,
                transactions,
            },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to fetch bank reconciliation"
        );
    }
}

export async function createFinanceReconciliation(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const body = req.body as CreateFinanceReconciliationInput;
        const transactionIds = [
            ...new Set(body.transactionIds ?? []),
        ];
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [bankAccount] = await tx
                .select({
                    id: financeBankAccounts.id,
                    isActive: financeBankAccounts.isActive,
                })
                .from(financeBankAccounts)
                .where(
                    and(
                        eq(
                            financeBankAccounts.id,
                            body.bankAccountId
                        ),
                        eq(
                            financeBankAccounts.tenantId,
                            context.tenantId
                        )
                    )
                )
                .limit(1);

            if (!bankAccount) {
                throw new FinancePostingError(
                    "Bank account not found",
                    404
                );
            }

            const [duplicate] = await tx
                .select({ id: financeBankReconciliations.id })
                .from(financeBankReconciliations)
                .where(
                    and(
                        eq(
                            financeBankReconciliations.tenantId,
                            context.tenantId
                        ),
                        eq(
                            financeBankReconciliations.bankAccountId,
                            body.bankAccountId
                        ),
                        eq(
                            financeBankReconciliations.statementDate,
                            body.statementDate
                        )
                    )
                )
                .limit(1);

            if (duplicate) {
                throw new FinancePostingError(
                    "A reconciliation already exists for this bank account and statement date",
                    409
                );
            }

            const bookBalance = await getBankBookBalance(
                tx,
                context.tenantId,
                body.bankAccountId,
                body.statementDate
            );

            const statementMinor = parseMoneyToMinorUnits(
                body.statementBalance
            );

            if (statementMinor === null) {
                throw new FinancePostingError(
                    "Statement balance is invalid",
                    400
                );
            }

            const bookMinor =
                parseMoneyToMinorUnits(bookBalance) ?? 0n;
            const differenceMinor = statementMinor - bookMinor;
            const status =
                differenceMinor === 0n ? "RECONCILED" : "OPEN";

            const [reconciliation] = await tx
                .insert(financeBankReconciliations)
                .values({
                    tenantId: context.tenantId,
                    bankAccountId: body.bankAccountId,
                    statementDate: body.statementDate,
                    statementBalance: body.statementBalance,
                    bookBalance,
                    difference:
                        minorUnitsToDecimalString(differenceMinor),
                    status,
                    notes: body.notes ?? null,
                    reconciledBy:
                        status === "RECONCILED"
                            ? context.userId
                            : null,
                    reconciledAt:
                        status === "RECONCILED"
                            ? new Date()
                            : null,
                })
                .returning();

            if (!reconciliation) {
                throw new FinancePostingError(
                    "Failed to create bank reconciliation",
                    500
                );
            }

            let linkedTransactions = 0;

            if (transactionIds.length > 0) {
                const linked = await tx
                    .update(financeBankTransactions)
                    .set({ reconciliationId: reconciliation.id })
                    .where(
                        and(
                            eq(
                                financeBankTransactions.tenantId,
                                context.tenantId
                            ),
                            eq(
                                financeBankTransactions.bankAccountId,
                                body.bankAccountId
                            ),
                            inArray(
                                financeBankTransactions.id,
                                transactionIds
                            ),
                            isNull(
                                financeBankTransactions.reconciliationId
                            ),
                            lte(
                                financeBankTransactions.transactionDate,
                                body.statementDate
                            )
                        )
                    )
                    .returning({
                        id: financeBankTransactions.id,
                    });

                if (linked.length !== transactionIds.length) {
                    throw new FinancePostingError(
                        "One or more bank transactions are already reconciled, belong to another bank account, or fall after the statement date",
                        409
                    );
                }

                linkedTransactions = linked.length;
            }

            await writeFinanceAudit(tx, context, {
                action: "RECONCILE",
                resource: "finance_bank_reconciliation",
                resourceId: reconciliation.id,
                newValues: {
                    bankAccountId: reconciliation.bankAccountId,
                    statementDate: reconciliation.statementDate,
                    statementBalance:
                        reconciliation.statementBalance,
                    bookBalance: reconciliation.bookBalance,
                    difference: reconciliation.difference,
                    status: reconciliation.status,
                    linkedTransactions,
                },
            });

            return {
                reconciliation,
                linkedTransactions,
            };
        });

        return res.status(201).json({
            success: true,
            message:
                result.reconciliation.status === "RECONCILED"
                    ? "Bank reconciliation completed successfully"
                    : "Bank reconciliation opened with an outstanding difference",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to create bank reconciliation"
        );
    }
}
