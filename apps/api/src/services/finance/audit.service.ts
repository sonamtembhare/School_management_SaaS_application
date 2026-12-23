import { auditLogs } from "@school-saas/database";
import type { FinanceTransaction } from "./types.js";

export type FinanceAuditContext = {
    tenantId: string;
    userId?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
};

export type FinanceAuditEntry = {
    action: string;
    resource: string;
    resourceId?: string | null;
    oldValues?: Record<string, unknown> | null;
    newValues?: Record<string, unknown> | null;
};

// Writes to the existing tenant-scoped `audit_logs` table.
export async function writeFinanceAudit(
    tx: FinanceTransaction,
    context: FinanceAuditContext,
    entry: FinanceAuditEntry
): Promise<void> {
    await tx.insert(auditLogs).values({
        tenantId: context.tenantId,
        userId: context.userId ?? null,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId ?? null,
        oldValues: entry.oldValues ?? null,
        newValues: entry.newValues ?? null,
        ipAddress: context.ipAddress ?? null,
        userAgent: context.userAgent ?? null,
    });
}