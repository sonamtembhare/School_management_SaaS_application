import type { Request, Response } from "express";
import {
    and,
    asc,
    desc,
    eq,
    gte,
    ilike,
    inArray,
    isNotNull,
    isNull,
    lte,
    or,
    sql,
} from "drizzle-orm";

import {
    feePayments,
    feeStructures,
    financeBankTransactions,
    financeJournals,
    students,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import { writeFinanceAudit } from "../services/finance/audit.service.js";
import {
    FinancePostingError,
    postJournal,
} from "../services/finance/posting.service.js";
import {
    getAccountByCode,
    getFinanceContext,
    getPaginationMeta,
    getSettlementAccount,
    normalizeSearch,
    sendFinanceError,
} from "../services/finance/common.service.js";
import type { PostFeeCollectionsInput } from "../validators/finance.validator.js";

type FeeCollectionListQuery = {
    page: number;
    limit: number;
    studentId?: string;
    posted?: boolean;
    fromDate?: string;
    toDate?: string;
    search?: string;
};

function buildFeeCollectionConditions(
    tenantId: string,
    query: FeeCollectionListQuery
) {
    const conditions = [eq(feePayments.tenantId, tenantId)];

    if (query.studentId) {
        conditions.push(eq(feePayments.studentId, query.studentId));
    }

    if (query.posted === true) {
        conditions.push(isNotNull(financeJournals.id));
    } else if (query.posted === false) {
        conditions.push(isNull(financeJournals.id));
    }

    if (query.fromDate) {
        conditions.push(gte(feePayments.paymentDate, query.fromDate));
    }

    if (query.toDate) {
        conditions.push(lte(feePayments.paymentDate, query.toDate));
    }

    const search = normalizeSearch(query.search);

    if (search) {
        const searchCondition = or(
            ilike(students.firstName, search),
            ilike(students.lastName, search),
            ilike(students.admissionNumber, search),
            ilike(feePayments.transactionReference, search),
            ilike(feeStructures.feeName, search)
        );

        if (searchCondition) {
            conditions.push(searchCondition);
        }
    }

    return conditions;
}

export async function getFinanceFeeCollections(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const query =
            res.locals.validatedQuery as FeeCollectionListQuery;
        const db = getDatabase();
        const conditions = buildFeeCollectionConditions(
            context.tenantId,
            query
        );
        const where = and(...conditions);
        const offset = (query.page - 1) * query.limit;

        const joined = db
            .select({
                id: feePayments.id,
                studentId: feePayments.studentId,
                studentFirstName: students.firstName,
                studentLastName: students.lastName,
                studentAdmissionNumber: students.admissionNumber,
                feeStructureId: feePayments.feeStructureId,
                feeName: feeStructures.feeName,
                amount: feePayments.amount,
                paymentMethod: feePayments.paymentMethod,
                transactionReference:
                    feePayments.transactionReference,
                paymentDate: feePayments.paymentDate,
                status: feePayments.status,
                receivedBy: feePayments.receivedBy,
                createdAt: feePayments.createdAt,
                journalId: financeJournals.id,
                voucherNumber: financeJournals.voucherNumber,
                journalEntryDate: financeJournals.entryDate,
            })
            .from(feePayments)
            .leftJoin(
                students,
                and(
                    eq(feePayments.studentId, students.id),
                    eq(students.tenantId, context.tenantId)
                )
            )
            .leftJoin(
                feeStructures,
                and(
                    eq(feePayments.feeStructureId, feeStructures.id),
                    eq(feeStructures.tenantId, context.tenantId)
                )
            )
            .leftJoin(
                financeJournals,
                and(
                    eq(financeJournals.tenantId, context.tenantId),
                    eq(financeJournals.referenceType, "FEE_PAYMENT"),
                    eq(financeJournals.referenceId, feePayments.id)
                )
            );

        const [[countRow], rows] = await Promise.all([
            db
                .select({ count: sql<number>`count(*)::int` })
                .from(feePayments)
                .leftJoin(
                    students,
                    and(
                        eq(feePayments.studentId, students.id),
                        eq(students.tenantId, context.tenantId)
                    )
                )
                .leftJoin(
                    feeStructures,
                    and(
                        eq(
                            feePayments.feeStructureId,
                            feeStructures.id
                        ),
                        eq(feeStructures.tenantId, context.tenantId)
                    )
                )
                .leftJoin(
                    financeJournals,
                    and(
                        eq(
                            financeJournals.tenantId,
                            context.tenantId
                        ),
                        eq(
                            financeJournals.referenceType,
                            "FEE_PAYMENT"
                        ),
                        eq(
                            financeJournals.referenceId,
                            feePayments.id
                        )
                    )
                )
                .where(where),
            joined
                .orderBy(
                    desc(feePayments.paymentDate),
                    desc(feePayments.createdAt)
                )
                .limit(query.limit)
                .offset(offset),
        ]);

        return res.status(200).json({
            success: true,
            message: "Fee collections fetched successfully",
            data: {
                items: rows.map((row) => ({
                    ...row,
                    posted: row.journalId !== null,
                })),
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
            "Failed to fetch fee collections"
        );
    }
}

export async function postFinanceFeeCollections(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const body = req.body as PostFeeCollectionsInput;
        const paymentIds = [...new Set(body.paymentIds)];
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const payments = await tx
                .select({
                    id: feePayments.id,
                    studentId: feePayments.studentId,
                    feeStructureId: feePayments.feeStructureId,
                    amount: feePayments.amount,
                    paymentMethod: feePayments.paymentMethod,
                    transactionReference:
                        feePayments.transactionReference,
                    paymentDate: feePayments.paymentDate,
                })
                .from(feePayments)
                .where(
                    and(
                        eq(feePayments.tenantId, context.tenantId),
                        eq(feePayments.status, "completed"),
                        inArray(feePayments.id, paymentIds)
                    )
                )
                .orderBy(asc(feePayments.paymentDate))
                .for("update");

            if (payments.length !== paymentIds.length) {
                throw new FinancePostingError(
                    "One or more fee collections were not found",
                    404
                );
            }

            const existingJournals = await tx
                .select({
                    id: financeJournals.id,
                    referenceId: financeJournals.referenceId,
                })
                .from(financeJournals)
                .where(
                    and(
                        eq(
                            financeJournals.tenantId,
                            context.tenantId
                        ),
                        eq(
                            financeJournals.referenceType,
                            "FEE_PAYMENT"
                        ),
                        inArray(
                            financeJournals.referenceId,
                            paymentIds
                        )
                    )
                );

            const alreadyPosted = new Set(
                existingJournals
                    .map((journal) => journal.referenceId)
                    .filter((id): id is string => Boolean(id))
            );

            const feeIncomeAccount = await getAccountByCode(
                tx,
                context.tenantId,
                "4000"
            );

            if (!feeIncomeAccount || !feeIncomeAccount.isActive) {
                throw new FinancePostingError(
                    "Fee income account is not configured. Initialize Finance setup first.",
                    409
                );
            }

            const posted: Array<{
                paymentId: string;
                journalId: string;
                voucherNumber: string;
            }> = [];
            const skipped: string[] = [];

            for (const payment of payments) {
                if (alreadyPosted.has(payment.id)) {
                    skipped.push(payment.id);
                    continue;
                }

                const settlement = await getSettlementAccount(
                    tx,
                    context.tenantId,
                    {
                        bankAccountId: null,
                        paymentMode:
                            payment.paymentMethod === "CASH"
                                ? "CASH"
                                : "BANK",
                    }
                );

                const { journal } = await postJournal(tx, {
                    tenantId: context.tenantId,
                    userId: context.userId,
                    voucherType: "RECEIPT",
                    entryDate: payment.paymentDate,
                    narration: `Fee collection ${payment.transactionReference ?? payment.id}`,
                    referenceType: "FEE_PAYMENT",
                    referenceId: payment.id,
                    lines: [
                        {
                            accountId: settlement.accountId,
                            debit: payment.amount,
                            description:
                                payment.transactionReference ??
                                "Fee collection",
                        },
                        {
                            accountId: feeIncomeAccount.id,
                            credit: payment.amount,
                            description: "Fee income",
                        },
                    ],
                    ipAddress: context.ipAddress,
                    userAgent: context.userAgent,
                });

                if (settlement.bankAccountId) {
                    await tx.insert(financeBankTransactions).values({
                        tenantId: context.tenantId,
                        bankAccountId: settlement.bankAccountId,
                        transactionDate: payment.paymentDate,
                        type: "DEPOSIT",
                        amount: payment.amount,
                        reference:
                            payment.transactionReference ?? null,
                        description: "Fee collection posting",
                        journalId: journal.id,
                        createdBy: context.userId,
                    });
                }

                posted.push({
                    paymentId: payment.id,
                    journalId: journal.id,
                    voucherNumber: journal.voucherNumber,
                });
            }

            await writeFinanceAudit(tx, context, {
                action: "POST_FEE_COLLECTIONS",
                resource: "finance_fee_collection",
                newValues: {
                    requestedPaymentIds: paymentIds,
                    postedPaymentIds: posted.map(
                        (item) => item.paymentId
                    ),
                    alreadyPostedPaymentIds: skipped,
                    journalIds: posted.map((item) => item.journalId),
                },
            });

            return {
                postedCount: posted.length,
                alreadyPostedCount: skipped.length,
                posted,
                skippedPaymentIds: skipped,
            };
        });

        return res.status(200).json({
            success: true,
            message:
                result.postedCount > 0
                    ? "Fee collections posted successfully"
                    : "Selected fee collections were already posted",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to post fee collections"
        );
    }
}
