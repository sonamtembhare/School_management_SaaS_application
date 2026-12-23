import type { Request, Response } from "express";
import {
    and,
    asc,
    desc,
    eq,
    gte,
    inArray,
    lte,
    sql,
} from "drizzle-orm";

import { auditLogs } from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import {
    getFinanceContext,
    getPaginationMeta,
    sendFinanceError,
} from "../services/finance/common.service.js";

type AuditListQuery = {
    page: number;
    limit: number;
    resource?: string;
    resourceId?: string;
    action?: string;
    fromDate?: string;
    toDate?: string;
};

const FINANCE_RESOURCES = [
    "finance_account",
    "finance_category",
    "finance_income",
    "finance_expense",
    "finance_journal",
    "finance_bank_account",
    "finance_bank_transaction",
    "finance_bank_reconciliation",
    "finance_fee_collection",
    "finance_defaults",
] as const;

export async function getFinanceAuditLog(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const query = res.locals.validatedQuery as AuditListQuery;
        const db = getDatabase();
        const conditions = [
            eq(auditLogs.tenantId, context.tenantId),
        ];

        if (query.resource) {
            conditions.push(eq(auditLogs.resource, query.resource));
        } else {
            conditions.push(
                inArray(auditLogs.resource, [...FINANCE_RESOURCES])
            );
        }

        if (query.resourceId) {
            conditions.push(eq(auditLogs.resourceId, query.resourceId));
        }

        if (query.action) {
            conditions.push(eq(auditLogs.action, query.action));
        }

        if (query.fromDate) {
            conditions.push(
                gte(
                    auditLogs.createdAt,
                    new Date(`${query.fromDate}T00:00:00.000Z`)
                )
            );
        }

        if (query.toDate) {
            conditions.push(
                lte(
                    auditLogs.createdAt,
                    new Date(`${query.toDate}T23:59:59.999Z`)
                )
            );
        }

        const where = and(...conditions);

        const [[countRow], rows] = await Promise.all([
            db
                .select({ count: sql<number>`count(*)::int` })
                .from(auditLogs)
                .where(where),
            db
                .select()
                .from(auditLogs)
                .where(where)
                .orderBy(
                    desc(auditLogs.createdAt),
                    asc(auditLogs.action)
                )
                .limit(query.limit)
                .offset((query.page - 1) * query.limit),
        ]);

        return res.status(200).json({
            success: true,
            message: "Finance audit log fetched successfully",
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
            "Failed to fetch Finance audit log"
        );
    }
}
