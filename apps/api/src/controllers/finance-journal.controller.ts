import type { Request, Response } from "express";
import {
    and,
    asc,
    desc,
    eq,
    gte,
    ilike,
    lte,
    or,
    sql,
} from "drizzle-orm";

import {
    financeAccounts,
    financeJournalLines,
    financeJournals,
    users,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import {
    FinancePostingError,
    postJournal,
    reverseJournal,
    type VoucherType,
} from "../services/finance/posting.service.js";
import {
    getFinanceContext,
    getPaginationMeta,
    normalizeSearch,
    sendFinanceError,
} from "../services/finance/common.service.js";
import type { CreateFinanceJournalInput } from "../validators/finance.validator.js";

type JournalListQuery = {
    page: number;
    limit: number;
    voucherType?: string;
    status?: string;
    referenceType?: string;
    fromDate?: string;
    toDate?: string;
    search?: string;
};

function buildJournalConditions(
    tenantId: string,
    query: JournalListQuery
) {
    const conditions = [eq(financeJournals.tenantId, tenantId)];

    if (query.voucherType) {
        conditions.push(
            eq(financeJournals.voucherType, query.voucherType)
        );
    }

    if (query.status) {
        conditions.push(eq(financeJournals.status, query.status));
    }

    if (query.referenceType) {
        conditions.push(
            eq(financeJournals.referenceType, query.referenceType)
        );
    }

    if (query.fromDate) {
        conditions.push(
            gte(financeJournals.entryDate, query.fromDate)
        );
    }

    if (query.toDate) {
        conditions.push(lte(financeJournals.entryDate, query.toDate));
    }

    const search = normalizeSearch(query.search);

    if (search) {
        const searchCondition = or(
            ilike(financeJournals.voucherNumber, search),
            ilike(financeJournals.narration, search)
        );

        if (searchCondition) {
            conditions.push(searchCondition);
        }
    }

    return conditions;
}

export async function getFinanceJournals(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const query = res.locals.validatedQuery as JournalListQuery;
        const db = getDatabase();
        const conditions = buildJournalConditions(
            context.tenantId,
            query
        );
        const where = and(...conditions);
        const offset = (query.page - 1) * query.limit;

        const postedByName = sql<string | null>`(
            select ${users.name}
            from ${users}
            where ${users.id} = ${financeJournals.postedBy}
        )`;

        const [[countRow], rows] = await Promise.all([
            db
                .select({ count: sql<number>`count(*)::int` })
                .from(financeJournals)
                .where(where),
            db
                .select({
                    id: financeJournals.id,
                    voucherNumber: financeJournals.voucherNumber,
                    voucherType: financeJournals.voucherType,
                    entryDate: financeJournals.entryDate,
                    narration: financeJournals.narration,
                    referenceType: financeJournals.referenceType,
                    referenceId: financeJournals.referenceId,
                    status: financeJournals.status,
                    reversalOfId: financeJournals.reversalOfId,
                    totalDebit: financeJournals.totalDebit,
                    totalCredit: financeJournals.totalCredit,
                    postedBy: financeJournals.postedBy,
                    postedByName,
                    postedAt: financeJournals.postedAt,
                    createdAt: financeJournals.createdAt,
                    lineCount: sql<number>`(
                        select count(*)::int
                        from ${financeJournalLines}
                        where ${financeJournalLines.journalId} = ${financeJournals.id}
                          and ${financeJournalLines.tenantId} = ${context.tenantId}
                    )`,
                })
                .from(financeJournals)
                .where(where)
                .orderBy(
                    desc(financeJournals.entryDate),
                    desc(financeJournals.createdAt)
                )
                .limit(query.limit)
                .offset(offset),
        ]);

        return res.status(200).json({
            success: true,
            message: "Finance journals fetched successfully",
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
            "Failed to fetch Finance journals"
        );
    }
}

export async function getFinanceJournalById(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const journalId = req.params.id as string;
        const db = getDatabase();

        const [journal] = await db
            .select()
            .from(financeJournals)
            .where(
                and(
                    eq(financeJournals.id, journalId),
                    eq(financeJournals.tenantId, context.tenantId)
                )
            )
            .limit(1);

        if (!journal) {
            return res.status(404).json({
                success: false,
                message: "Finance journal not found",
            });
        }

        const lines = await db
            .select({
                id: financeJournalLines.id,
                accountId: financeJournalLines.accountId,
                accountCode: financeAccounts.code,
                accountName: financeAccounts.name,
                debit: financeJournalLines.debit,
                credit: financeJournalLines.credit,
                description: financeJournalLines.description,
                createdAt: financeJournalLines.createdAt,
            })
            .from(financeJournalLines)
            .innerJoin(
                financeAccounts,
                and(
                    eq(
                        financeJournalLines.accountId,
                        financeAccounts.id
                    ),
                    eq(financeAccounts.tenantId, context.tenantId)
                )
            )
            .where(
                and(
                    eq(
                        financeJournalLines.journalId,
                        journal.id
                    ),
                    eq(
                        financeJournalLines.tenantId,
                        context.tenantId
                    )
                )
            )
            .orderBy(asc(financeJournalLines.createdAt));

        return res.status(200).json({
            success: true,
            message: "Finance journal fetched successfully",
            data: {
                ...journal,
                lines,
            },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to fetch Finance journal"
        );
    }
}

export async function createFinanceJournal(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const body = req.body as CreateFinanceJournalInput;
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            return postJournal(tx, {
                tenantId: context.tenantId,
                userId: context.userId,
                voucherType: body.voucherType as VoucherType,
                entryDate: body.entryDate,
                narration: body.narration,
                referenceType: null,
                referenceId: null,
                lines: body.lines.map((line) => ({
                    accountId: line.accountId,
                    debit: line.debit,
                    credit: line.credit,
                    description: line.description,
                })),
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
            });
        });

        return res.status(201).json({
            success: true,
            message: "Finance journal posted successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to post Finance journal"
        );
    }
}

export async function reverseFinanceJournal(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const journalId = req.params.id as string;
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [journal] = await tx
                .select()
                .from(financeJournals)
                .where(
                    and(
                        eq(financeJournals.id, journalId),
                        eq(
                            financeJournals.tenantId,
                            context.tenantId
                        )
                    )
                )
                .limit(1)
                .for("update");

            if (!journal) {
                throw new FinancePostingError(
                    "Finance journal not found",
                    404
                );
            }

            if (journal.status === "REVERSED") {
                throw new FinancePostingError(
                    "Finance journal has already been reversed",
                    409
                );
            }

            if (journal.reversalOfId) {
                throw new FinancePostingError(
                    "A reversal journal cannot itself be reversed",
                    409
                );
            }

            if (journal.referenceType) {
                throw new FinancePostingError(
                    "System-generated journals must be reversed from their source record",
                    409
                );
            }

            return reverseJournal(tx, {
                tenantId: context.tenantId,
                userId: context.userId,
                journalId: journal.id,
                entryDate: req.body?.entryDate as string | undefined,
                narration: req.body?.narration as
                    | string
                    | undefined,
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
            });
        });

        return res.status(200).json({
            success: true,
            message: "Finance journal reversed successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to reverse Finance journal"
        );
    }
}
