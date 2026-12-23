import type { Request, Response } from "express";
import { and, asc, eq, ilike, or, sql } from "drizzle-orm";

import {
    financeAccounts,
    financeCategories,
    financeExpenses,
    financeIncome,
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
    CreateFinanceCategoryInput,
    UpdateFinanceCategoryInput,
} from "../validators/finance.validator.js";

type CategoryListQuery = {
    page: number;
    limit: number;
    kind?: "INCOME" | "EXPENSE";
    isActive?: boolean;
    search?: string;
};

async function findCategory(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    categoryId: string
) {
    const [category] = await db
        .select()
        .from(financeCategories)
        .where(
            and(
                eq(financeCategories.id, categoryId),
                eq(financeCategories.tenantId, tenantId)
            )
        )
        .limit(1);

    return category ?? null;
}

async function validateCategoryAccount(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    accountId: string,
    kind: "INCOME" | "EXPENSE"
) {
    const [account] = await db
        .select({
            id: financeAccounts.id,
            type: financeAccounts.type,
            isActive: financeAccounts.isActive,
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

    if (account.type !== kind) {
        throw new FinancePostingError(
            `${kind === "INCOME" ? "Income" : "Expense"} categories must use a ${kind === "INCOME" ? "income" : "expense"} ledger account`,
            400
        );
    }

    return account;
}

export async function getFinanceCategories(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const query = res.locals.validatedQuery as CategoryListQuery;
        const db = getDatabase();

        const conditions = [
            eq(financeCategories.tenantId, context.tenantId),
        ];

        if (query.kind) {
            conditions.push(eq(financeCategories.kind, query.kind));
        }

        if (query.isActive !== undefined) {
            conditions.push(
                eq(financeCategories.isActive, query.isActive)
            );
        }

        const search = normalizeSearch(query.search);

        if (search) {
            const searchCondition = or(
                ilike(financeCategories.name, search),
                ilike(financeAccounts.code, search)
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
                .from(financeCategories)
                .leftJoin(
                    financeAccounts,
                    and(
                        eq(
                            financeCategories.accountId,
                            financeAccounts.id
                        ),
                        eq(
                            financeAccounts.tenantId,
                            context.tenantId
                        )
                    )
                )
                .where(where),
            db
                .select({
                    id: financeCategories.id,
                    kind: financeCategories.kind,
                    name: financeCategories.name,
                    accountId: financeCategories.accountId,
                    accountCode: financeAccounts.code,
                    accountName: financeAccounts.name,
                    isSystem: financeCategories.isSystem,
                    isActive: financeCategories.isActive,
                    description: financeCategories.description,
                    createdAt: financeCategories.createdAt,
                    updatedAt: financeCategories.updatedAt,
                })
                .from(financeCategories)
                .leftJoin(
                    financeAccounts,
                    and(
                        eq(
                            financeCategories.accountId,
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
                    asc(financeCategories.kind),
                    asc(financeCategories.name)
                )
                .limit(query.limit)
                .offset(offset),
        ]);

        return res.status(200).json({
            success: true,
            message: "Finance categories fetched successfully",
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
            "Failed to fetch Finance categories"
        );
    }
}

export async function createFinanceCategory(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const body = req.body as CreateFinanceCategoryInput;
        const db = getDatabase();

        if (!body.accountId) {
            throw new FinancePostingError(
                "A ledger account is required for a Finance category",
                400
            );
        }

        await validateCategoryAccount(
            db,
            context.tenantId,
            body.accountId,
            body.kind
        );

        const result = await db.transaction(async (tx) => {
            const [category] = await tx
                .insert(financeCategories)
                .values({
                    tenantId: context.tenantId,
                    kind: body.kind,
                    name: body.name,
                    accountId: body.accountId ?? null,
                    isSystem: false,
                    isActive: true,
                    description: body.description ?? null,
                })
                .returning();

            if (!category) {
                throw new FinancePostingError(
                    "Failed to create Finance category",
                    500
                );
            }

            await writeFinanceAudit(tx, context, {
                action: "CREATE",
                resource: "finance_category",
                resourceId: category.id,
                newValues: {
                    kind: category.kind,
                    name: category.name,
                    accountId: category.accountId,
                },
            });

            return category;
        });

        return res.status(201).json({
            success: true,
            message: "Finance category created successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to create Finance category"
        );
    }
}

export async function updateFinanceCategory(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const categoryId = req.params.id as string;
        const body = req.body as UpdateFinanceCategoryInput;
        const db = getDatabase();

        const existing = await findCategory(
            db,
            context.tenantId,
            categoryId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Finance category not found",
            });
        }

        const nextKind = (body.kind ?? existing.kind) as
            | "INCOME"
            | "EXPENSE";
        const nextAccountId =
            body.accountId === undefined
                ? existing.accountId
                : body.accountId;

        if (nextAccountId) {
            await validateCategoryAccount(
                db,
                context.tenantId,
                nextAccountId,
                nextKind
            );
        }

        if (body.kind && body.kind !== existing.kind) {
            const [usage] = await db
                .select({
                    income: sql<number>`(
                        select count(*)::int
                        from ${financeIncome}
                        where ${financeIncome.categoryId} = ${existing.id}
                          and ${financeIncome.tenantId} = ${context.tenantId}
                    )`,
                    expenses: sql<number>`(
                        select count(*)::int
                        from ${financeExpenses}
                        where ${financeExpenses.categoryId} = ${existing.id}
                          and ${financeExpenses.tenantId} = ${context.tenantId}
                    )`,
                })
                .from(financeCategories)
                .where(eq(financeCategories.id, existing.id))
                .limit(1);

            if (
                (usage?.income ?? 0) > 0 ||
                (usage?.expenses ?? 0) > 0
            ) {
                throw new FinancePostingError(
                    "Category kind cannot change after transactions use it",
                    409
                );
            }
        }

        const result = await db.transaction(async (tx) => {
            const [category] = await tx
                .update(financeCategories)
                .set({
                    kind: nextKind,
                    name: body.name ?? existing.name,
                    accountId: nextAccountId,
                    isActive: body.isActive ?? existing.isActive,
                    description:
                        body.description === undefined
                            ? existing.description
                            : body.description,
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(financeCategories.id, existing.id),
                        eq(
                            financeCategories.tenantId,
                            context.tenantId
                        )
                    )
                )
                .returning();

            await writeFinanceAudit(tx, context, {
                action: "UPDATE",
                resource: "finance_category",
                resourceId: existing.id,
                oldValues: {
                    kind: existing.kind,
                    name: existing.name,
                    accountId: existing.accountId,
                    isActive: existing.isActive,
                    description: existing.description,
                },
                newValues: {
                    kind: category.kind,
                    name: category.name,
                    accountId: category.accountId,
                    isActive: category.isActive,
                    description: category.description,
                },
            });

            return category;
        });

        return res.status(200).json({
            success: true,
            message: "Finance category updated successfully",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to update Finance category"
        );
    }
}

export async function updateFinanceCategoryStatus(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const categoryId = req.params.id as string;
        const { isActive } = req.body as { isActive: boolean };
        const db = getDatabase();

        const existing = await findCategory(
            db,
            context.tenantId,
            categoryId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Finance category not found",
            });
        }

        const result = await db.transaction(async (tx) => {
            const [category] = await tx
                .update(financeCategories)
                .set({ isActive, updatedAt: new Date() })
                .where(
                    and(
                        eq(financeCategories.id, existing.id),
                        eq(
                            financeCategories.tenantId,
                            context.tenantId
                        )
                    )
                )
                .returning();

            await writeFinanceAudit(tx, context, {
                action: isActive ? "ACTIVATE" : "DEACTIVATE",
                resource: "finance_category",
                resourceId: existing.id,
                oldValues: { isActive: existing.isActive },
                newValues: { isActive },
            });

            return category;
        });

        return res.status(200).json({
            success: true,
            message: isActive
                ? "Finance category activated"
                : "Finance category deactivated",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to update Finance category status"
        );
    }
}

export async function deleteFinanceCategory(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const categoryId = req.params.id as string;
        const db = getDatabase();

        const existing = await findCategory(
            db,
            context.tenantId,
            categoryId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Finance category not found",
            });
        }

        if (existing.isSystem) {
            throw new FinancePostingError(
                "System categories cannot be deleted; deactivate them instead",
                409
            );
        }

        const [usage] = await db
            .select({
                income: sql<number>`(
                    select count(*)::int
                    from ${financeIncome}
                    where ${financeIncome.categoryId} = ${existing.id}
                      and ${financeIncome.tenantId} = ${context.tenantId}
                )`,
                expenses: sql<number>`(
                    select count(*)::int
                    from ${financeExpenses}
                    where ${financeExpenses.categoryId} = ${existing.id}
                      and ${financeExpenses.tenantId} = ${context.tenantId}
                )`,
            })
            .from(financeCategories)
            .where(eq(financeCategories.id, existing.id))
            .limit(1);

        if ((usage?.income ?? 0) > 0 || (usage?.expenses ?? 0) > 0) {
            throw new FinancePostingError(
                "This category is in use and cannot be deleted; deactivate it instead",
                409
            );
        }

        await db.transaction(async (tx) => {
            await tx
                .delete(financeCategories)
                .where(
                    and(
                        eq(financeCategories.id, existing.id),
                        eq(
                            financeCategories.tenantId,
                            context.tenantId
                        )
                    )
                );

            await writeFinanceAudit(tx, context, {
                action: "DELETE",
                resource: "finance_category",
                resourceId: existing.id,
                oldValues: {
                    kind: existing.kind,
                    name: existing.name,
                },
            });
        });

        return res.status(200).json({
            success: true,
            message: "Finance category deleted successfully",
            data: { id: existing.id },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to delete Finance category"
        );
    }
}
