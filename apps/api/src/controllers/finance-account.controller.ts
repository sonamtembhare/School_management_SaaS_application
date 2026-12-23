import type { Request, Response } from "express";
import { and, asc, eq, ilike, or, sql } from "drizzle-orm";

import {
    financeAccounts,
    financeBankAccounts,
    financeCategories,
    financeJournalLines,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import { writeFinanceAudit } from "../services/finance/audit.service.js";
import {
    FinancePostingError,
} from "../services/finance/posting.service.js";
import {
    getFinanceContext,
    getPaginationMeta,
    normalizeSearch,
    sendFinanceError,
} from "../services/finance/common.service.js";
import type {
    CreateFinanceAccountInput,
    UpdateFinanceAccountInput,
} from "../validators/finance.validator.js";

type AccountListQuery = {
    page: number;
    limit: number;
    type?: string;
    isActive?: boolean;
    search?: string;
};

function assertCashRule(type: string, isCash: boolean | undefined) {
    if (isCash && type !== "ASSET") {
        throw new FinancePostingError(
            "Only asset accounts can be marked as cash accounts",
            400
        );
    }
}

async function findAccount(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    accountId: string
) {
    const [account] = await db
        .select()
        .from(financeAccounts)
        .where(
            and(
                eq(financeAccounts.id, accountId),
                eq(financeAccounts.tenantId, tenantId)
            )
        )
        .limit(1);

    return account ?? null;
}

async function validateParent(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    parentId: string,
    accountType: string,
    accountId?: string
) {
    if (accountId && parentId === accountId) {
        throw new FinancePostingError(
            "An account cannot be its own parent",
            400
        );
    }

    const parent = await findAccount(db, tenantId, parentId);

    if (!parent) {
        throw new FinancePostingError("Parent account not found", 404);
    }

    if (!parent.isActive) {
        throw new FinancePostingError(
            "Parent account is inactive",
            409
        );
    }

    if (parent.type !== accountType) {
        throw new FinancePostingError(
            "Parent account type must match the child account type",
            400
        );
    }

    if (!accountId) {
        return parent;
    }

    // Walk up the ancestor chain to reject cycles.
    let currentId: string | null = parent.id;
    const seen = new Set<string>();

    while (currentId) {
        if (currentId === accountId) {
            throw new FinancePostingError(
                "Parent account would create a hierarchy cycle",
                409
            );
        }

        if (seen.has(currentId)) {
            break;
        }

        seen.add(currentId);

        const [current] = await db
            .select({ parentId: financeAccounts.parentId })
            .from(financeAccounts)
            .where(
                and(
                    eq(financeAccounts.id, currentId),
                    eq(financeAccounts.tenantId, tenantId)
                )
            )
            .limit(1);

        currentId = current?.parentId ?? null;
    }

    return parent;
}

export async function getFinanceAccounts(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const query = res.locals.validatedQuery as AccountListQuery;
        const db = getDatabase();

        const conditions = [eq(financeAccounts.tenantId, context.tenantId)];

        if (query.type) {
            conditions.push(eq(financeAccounts.type, query.type));
        }

        if (query.isActive !== undefined) {
            conditions.push(eq(financeAccounts.isActive, query.isActive));
        }

        const search = normalizeSearch(query.search);

        if (search) {
            const searchCondition = or(
                ilike(financeAccounts.code, search),
                ilike(financeAccounts.name, search)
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
                .from(financeAccounts)
                .where(where),
            db
                .select({
                    id: financeAccounts.id,
                    code: financeAccounts.code,
                    name: financeAccounts.name,
                    type: financeAccounts.type,
                    parentId: financeAccounts.parentId,
                    isCash: financeAccounts.isCash,
                    isSystem: financeAccounts.isSystem,
                    isActive: financeAccounts.isActive,
                    openingBalance: financeAccounts.openingBalance,
                    openingDate: financeAccounts.openingDate,
                    description: financeAccounts.description,
                    createdAt: financeAccounts.createdAt,
                    updatedAt: financeAccounts.updatedAt,
                })
                .from(financeAccounts)
                .where(where)
                .orderBy(
                    asc(financeAccounts.code),
                    asc(financeAccounts.name)
                )
                .limit(query.limit)
                .offset(offset),
        ]);

        return res.status(200).json({
            success: true,
            message: "Finance accounts fetched successfully",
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
            "Failed to fetch Finance accounts"
        );
    }
}

export async function getFinanceAccountById(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const accountId = req.params.id as string;
        const db = getDatabase();
        const account = await findAccount(
            db,
            context.tenantId,
            accountId
        );

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Finance account not found",
            });
        }

        let parent = null;

        if (account.parentId) {
            const [parentRow] = await db
                .select({
                    id: financeAccounts.id,
                    code: financeAccounts.code,
                    name: financeAccounts.name,
                })
                .from(financeAccounts)
                .where(
                    and(
                        eq(financeAccounts.id, account.parentId),
                        eq(financeAccounts.tenantId, context.tenantId)
                    )
                )
                .limit(1);

            parent = parentRow ?? null;
        }

        const [usage] = await db
            .select({
                journalLines: sql<number>`(
                    select count(*)::int
                    from ${financeJournalLines}
                    where ${financeJournalLines.accountId} = ${account.id}
                      and ${financeJournalLines.tenantId} = ${context.tenantId}
                )`,
                categories: sql<number>`(
                    select count(*)::int
                    from ${financeCategories}
                    where ${financeCategories.accountId} = ${account.id}
                      and ${financeCategories.tenantId} = ${context.tenantId}
                )`,
                bankAccounts: sql<number>`(
                    select count(*)::int
                    from ${financeBankAccounts}
                    where ${financeBankAccounts.accountId} = ${account.id}
                      and ${financeBankAccounts.tenantId} = ${context.tenantId}
                )`,
            })
            .from(financeAccounts)
            .where(eq(financeAccounts.id, account.id))
            .limit(1);

        return res.status(200).json({
            success: true,
            message: "Finance account fetched successfully",
            data: {
                ...account,
                parent,
                usage: usage ?? {
                    journalLines: 0,
                    categories: 0,
                    bankAccounts: 0,
                },
            },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to fetch Finance account"
        );
    }
}

export async function createFinanceAccount(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const body = req.body as CreateFinanceAccountInput;
        const db = getDatabase();

        assertCashRule(body.type, body.isCash);

        if (body.parentId) {
            await validateParent(
                db,
                context.tenantId,
                body.parentId,
                body.type
            );
        }

        const result = await db.transaction(async (tx) => {
            const [account] = await tx
                .insert(financeAccounts)
                .values({
                    tenantId: context.tenantId,
                    code: body.code,
                    name: body.name,
                    type: body.type,
                    parentId: body.parentId ?? null,
                    isCash: body.isCash ?? false,
                    isSystem: false,
                    isActive: true,
                    openingBalance: body.openingBalance ?? "0.00",
                    openingDate: body.openingDate ?? null,
                    description: body.description ?? null,
                })
                .returning();

            if (!account) {
                throw new FinancePostingError(
                    "Failed to create Finance account",
                    500
                );
            }

            await writeFinanceAudit(
                tx,
                context,
                {
                    action: "CREATE",
                    resource: "finance_account",
                    resourceId: account.id,
                    newValues: {
                        code: account.code,
                        name: account.name,
                        type: account.type,
                        parentId: account.parentId,
                    },
                }
            );

            return account;
        });

        return res.status(201).json({
            success: true,
            message: "Finance account created successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to create Finance account"
        );
    }
}

export async function updateFinanceAccount(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const accountId = req.params.id as string;
        const body = req.body as UpdateFinanceAccountInput;
        const db = getDatabase();

        const existing = await findAccount(
            db,
            context.tenantId,
            accountId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Finance account not found",
            });
        }

        if (body.code && body.code !== existing.code) {
            throw new FinancePostingError(
                "Account code cannot be changed after creation",
                409
            );
        }

        if (body.type && body.type !== existing.type) {
            throw new FinancePostingError(
                "Account type cannot be changed after creation",
                409
            );
        }

        const nextType = body.type ?? existing.type;
        const nextIsCash = body.isCash ?? existing.isCash;

        assertCashRule(nextType, nextIsCash);

        if (body.parentId) {
            await validateParent(
                db,
                context.tenantId,
                body.parentId,
                nextType,
                existing.id
            );
        }

        const result = await db.transaction(async (tx) => {
            const [account] = await tx
                .update(financeAccounts)
                .set({
                    name: body.name ?? existing.name,
                    parentId:
                        body.parentId === undefined
                            ? existing.parentId
                            : body.parentId,
                    isCash: nextIsCash,
                    isActive: body.isActive ?? existing.isActive,
                    openingBalance:
                        body.openingBalance ?? existing.openingBalance,
                    openingDate:
                        body.openingDate === undefined
                            ? existing.openingDate
                            : body.openingDate,
                    description:
                        body.description === undefined
                            ? existing.description
                            : body.description,
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(financeAccounts.id, existing.id),
                        eq(financeAccounts.tenantId, context.tenantId)
                    )
                )
                .returning();

            if (!account) {
                throw new FinancePostingError(
                    "Finance account not found",
                    404
                );
            }

            await writeFinanceAudit(
                tx,
                context,
                {
                    action: "UPDATE",
                    resource: "finance_account",
                    resourceId: account.id,
                    oldValues: {
                        name: existing.name,
                        parentId: existing.parentId,
                        isCash: existing.isCash,
                        isActive: existing.isActive,
                        openingBalance: existing.openingBalance,
                        description: existing.description,
                    },
                    newValues: {
                        name: account.name,
                        parentId: account.parentId,
                        isCash: account.isCash,
                        isActive: account.isActive,
                        openingBalance: account.openingBalance,
                        description: account.description,
                    },
                }
            );

            return account;
        });

        return res.status(200).json({
            success: true,
            message: "Finance account updated successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to update Finance account"
        );
    }
}

export async function updateFinanceAccountStatus(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const accountId = req.params.id as string;
        const { isActive } = req.body as { isActive: boolean };
        const db = getDatabase();

        const existing = await findAccount(
            db,
            context.tenantId,
            accountId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Finance account not found",
            });
        }

        const result = await db.transaction(async (tx) => {
            const [account] = await tx
                .update(financeAccounts)
                .set({ isActive, updatedAt: new Date() })
                .where(
                    and(
                        eq(financeAccounts.id, existing.id),
                        eq(financeAccounts.tenantId, context.tenantId)
                    )
                )
                .returning();

            await writeFinanceAudit(
                tx,
                context,
                {
                    action: isActive ? "ACTIVATE" : "DEACTIVATE",
                    resource: "finance_account",
                    resourceId: existing.id,
                    oldValues: { isActive: existing.isActive },
                    newValues: { isActive },
                }
            );

            return account;
        });

        return res.status(200).json({
            success: true,
            message: isActive
                ? "Finance account activated"
                : "Finance account deactivated",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to update Finance account status"
        );
    }
}

export async function deleteFinanceAccount(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const accountId = req.params.id as string;
        const db = getDatabase();

        const existing = await findAccount(
            db,
            context.tenantId,
            accountId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Finance account not found",
            });
        }

        if (existing.isSystem) {
            throw new FinancePostingError(
                "System accounts cannot be deleted; deactivate them instead",
                409
            );
        }

        if (Number(existing.openingBalance) !== 0) {
            throw new FinancePostingError(
                "Accounts with an opening balance cannot be deleted",
                409
            );
        }

        const [referenceCounts] = await db
            .select({
                journalLines: sql<number>`(
                    select count(*)::int
                    from ${financeJournalLines}
                    where ${financeJournalLines.accountId} = ${existing.id}
                      and ${financeJournalLines.tenantId} = ${context.tenantId}
                )`,
                categories: sql<number>`(
                    select count(*)::int
                    from ${financeCategories}
                    where ${financeCategories.accountId} = ${existing.id}
                      and ${financeCategories.tenantId} = ${context.tenantId}
                )`,
                bankAccounts: sql<number>`(
                    select count(*)::int
                    from ${financeBankAccounts}
                    where ${financeBankAccounts.accountId} = ${existing.id}
                      and ${financeBankAccounts.tenantId} = ${context.tenantId}
                )`,
                children: sql<number>`(
                    select count(*)::int
                    from ${financeAccounts}
                    where ${financeAccounts.parentId} = ${existing.id}
                      and ${financeAccounts.tenantId} = ${context.tenantId}
                )`,
            })
            .from(financeAccounts)
            .where(eq(financeAccounts.id, existing.id))
            .limit(1);

        if (
            (referenceCounts?.journalLines ?? 0) > 0 ||
            (referenceCounts?.categories ?? 0) > 0 ||
            (referenceCounts?.bankAccounts ?? 0) > 0 ||
            (referenceCounts?.children ?? 0) > 0
        ) {
            throw new FinancePostingError(
                "This account is in use and cannot be deleted; deactivate it instead",
                409
            );
        }

        await db.transaction(async (tx) => {
            await tx
                .delete(financeAccounts)
                .where(
                    and(
                        eq(financeAccounts.id, existing.id),
                        eq(financeAccounts.tenantId, context.tenantId)
                    )
                );

            await writeFinanceAudit(
                tx,
                context,
                {
                    action: "DELETE",
                    resource: "finance_account",
                    resourceId: existing.id,
                    oldValues: {
                        code: existing.code,
                        name: existing.name,
                        type: existing.type,
                    },
                }
            );
        });

        return res.status(200).json({
            success: true,
            message: "Finance account deleted successfully",
            data: { id: existing.id },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to delete Finance account"
        );
    }
}
