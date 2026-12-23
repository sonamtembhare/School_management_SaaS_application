import { and, asc, eq, inArray, sql } from "drizzle-orm";

import {
    financeAccounts,
    financeJournalLines,
    financeJournals,
} from "@school-saas/database";

import {
    minorUnitsToDecimalString,
    parseMoneyToMinorUnits,
    sumMinorUnits,
} from "../../utils/money.utils.js";

import { writeFinanceAudit } from "./audit.service.js";
import type { FinanceTransaction } from "./types.js";

export type VoucherType =
    | "RECEIPT"
    | "PAYMENT"
    | "CONTRA"
    | "JOURNAL";

export type JournalReferenceType =
    | "INCOME"
    | "EXPENSE"
    | "FEE_PAYMENT"
    | "BANK_TRANSACTION"
    | "MANUAL";

export type JournalLineInput = {
    accountId: string;
    debit?: string | null;
    credit?: string | null;
    description?: string | null;
};

export type PostJournalInput = {
    tenantId: string;
    userId?: string | null;
    voucherType: VoucherType;
    entryDate: string;
    narration?: string | null;
    referenceType?: JournalReferenceType | null;
    referenceId?: string | null;
    lines: JournalLineInput[];
    ipAddress?: string | null;
    userAgent?: string | null;
};

export type ReverseJournalInput = {
    tenantId: string;
    userId?: string | null;
    journalId: string;
    entryDate?: string;
    narration?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
};

export class FinancePostingError extends Error {
    status: number;

    constructor(message: string, status = 400) {
        super(message);
        this.name = "FinancePostingError";
        this.status = status;
    }
}

const VOUCHER_PREFIX: Record<VoucherType, string> = {
    RECEIPT: "RCP",
    PAYMENT: "PYT",
    CONTRA: "CNT",
    JOURNAL: "JRN",
};

type NormalizedLine = {
    accountId: string;
    debitMinor: bigint;
    creditMinor: bigint;
    debit: string;
    credit: string;
    description: string | null;
};

function normalizeLines(lines: JournalLineInput[]): NormalizedLine[] {
    if (!Array.isArray(lines) || lines.length < 2) {
        throw new FinancePostingError(
            "A journal entry requires at least two lines"
        );
    }

    return lines.map((line, index) => {
        if (
            !line ||
            typeof line.accountId !== "string" ||
            !line.accountId
        ) {
            throw new FinancePostingError(
                `Line ${index + 1} is missing an account`
            );
        }

        const debitMinor =
            line.debit === undefined ||
            line.debit === null ||
            line.debit === ""
                ? 0n
                : parseMoneyToMinorUnits(line.debit);

        const creditMinor =
            line.credit === undefined ||
            line.credit === null ||
            line.credit === ""
                ? 0n
                : parseMoneyToMinorUnits(line.credit);

        if (debitMinor === null || creditMinor === null) {
            throw new FinancePostingError(
                `Line ${index + 1} has an invalid amount`
            );
        }

        if (debitMinor < 0n || creditMinor < 0n) {
            throw new FinancePostingError(
                `Line ${index + 1} amount cannot be negative`
            );
        }

        const hasDebit = debitMinor > 0n;
        const hasCredit = creditMinor > 0n;

        if (hasDebit === hasCredit) {
            throw new FinancePostingError(
                `Line ${index + 1} must have exactly one of debit or credit`
            );
        }

        return {
            accountId: line.accountId,
            debitMinor,
            creditMinor,
            debit: minorUnitsToDecimalString(debitMinor),
            credit: minorUnitsToDecimalString(creditMinor),
            description: line.description?.trim() || null,
        };
    });
}

async function nextVoucherNumber(
    tx: FinanceTransaction,
    tenantId: string,
    voucherType: VoucherType,
    entryDate: string
): Promise<string> {
    const [row] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(financeJournals)
        .where(
            and(
                eq(financeJournals.tenantId, tenantId),
                eq(financeJournals.voucherType, voucherType),
                eq(financeJournals.entryDate, entryDate)
            )
        );

    const sequence = Number(row?.count ?? 0) + 1;
    const compactDate = entryDate.replaceAll("-", "");

    return `${VOUCHER_PREFIX[voucherType]}-${compactDate}-${String(
        sequence
    ).padStart(4, "0")}`;
}

async function assertAccountsBelongToTenant(
    tx: FinanceTransaction,
    tenantId: string,
    accountIds: string[]
): Promise<void> {
    const uniqueIds = [...new Set(accountIds)];

    if (uniqueIds.length === 0) {
        throw new FinancePostingError("At least one account is required");
    }

    const accounts = await tx
        .select({
            id: financeAccounts.id,
            isActive: financeAccounts.isActive,
        })
        .from(financeAccounts)
        .where(
            and(
                eq(financeAccounts.tenantId, tenantId),
                inArray(financeAccounts.id, uniqueIds)
            )
        );

    if (accounts.length !== uniqueIds.length) {
        throw new FinancePostingError(
            "One or more accounts do not belong to this school"
        );
    }

    if (accounts.some((account) => !account.isActive)) {
        throw new FinancePostingError(
            "Inactive accounts cannot be used in journal entries"
        );
    }
}

export async function postJournal(
    tx: FinanceTransaction,
    input: PostJournalInput
) {
    const normalized = normalizeLines(input.lines);

    const totalDebitMinor = sumMinorUnits(
        normalized.map((line) => line.debitMinor)
    );
    const totalCreditMinor = sumMinorUnits(
        normalized.map((line) => line.creditMinor)
    );

    if (
        totalDebitMinor !== totalCreditMinor ||
        totalDebitMinor <= 0n
    ) {
        throw new FinancePostingError(
            "Journal entry must be balanced and non-zero"
        );
    }

    await assertAccountsBelongToTenant(
        tx,
        input.tenantId,
        normalized.map((line) => line.accountId)
    );

    const voucherNumber = await nextVoucherNumber(
        tx,
        input.tenantId,
        input.voucherType,
        input.entryDate
    );

    const [draft] = await tx
        .insert(financeJournals)
        .values({
            tenantId: input.tenantId,
            voucherNumber,
            voucherType: input.voucherType,
            entryDate: input.entryDate,
            narration: input.narration?.trim() || null,
            referenceType: input.referenceType ?? null,
            referenceId: input.referenceId ?? null,
            status: "DRAFT",
            totalDebit: minorUnitsToDecimalString(totalDebitMinor),
            totalCredit: minorUnitsToDecimalString(totalCreditMinor),
            postedBy: null,
            postedAt: null,
        })
        .returning();

    if (!draft) {
        throw new FinancePostingError(
            "Failed to create journal entry",
            500
        );
    }

    await tx.insert(financeJournalLines).values(
        normalized.map((line) => ({
            tenantId: input.tenantId,
            journalId: draft.id,
            accountId: line.accountId,
            debit: line.debit,
            credit: line.credit,
            description: line.description,
        }))
    );

    // Post the entry (DRAFT -> POSTED). Database triggers allow line
    // inserts only while the journal is DRAFT and validate the final
    // balanced state at commit.
    const [journal] = await tx
        .update(financeJournals)
        .set({
            status: "POSTED",
            postedBy: input.userId ?? null,
            postedAt: new Date(),
            updatedAt: new Date(),
        })
        .where(
            and(
                eq(financeJournals.id, draft.id),
                eq(financeJournals.tenantId, input.tenantId)
            )
        )
        .returning();

    if (!journal) {
        throw new FinancePostingError(
            "Failed to post journal entry",
            500
        );
    }

    await writeFinanceAudit(
        tx,
        {
            tenantId: input.tenantId,
            userId: input.userId,
            ipAddress: input.ipAddress,
            userAgent: input.userAgent,
        },
        {
            action: "POST",
            resource: "finance_journal",
            resourceId: journal.id,
            newValues: {
                voucherNumber: journal.voucherNumber,
                voucherType: journal.voucherType,
                totalDebit: journal.totalDebit,
                totalCredit: journal.totalCredit,
                referenceType: journal.referenceType,
                referenceId: journal.referenceId,
            },
        }
    );

    return {
        journal,
        totalDebit: journal.totalDebit,
        totalCredit: journal.totalCredit,
    };
}

export async function reverseJournal(
    tx: FinanceTransaction,
    input: ReverseJournalInput
) {
    const [original] = await tx
        .select()
        .from(financeJournals)
        .where(
            and(
                eq(financeJournals.id, input.journalId),
                eq(financeJournals.tenantId, input.tenantId)
            )
        )
        .limit(1);

    if (!original) {
        throw new FinancePostingError(
            "Journal entry not found",
            404
        );
    }

    if (original.status === "REVERSED") {
        throw new FinancePostingError(
            "Journal entry has already been reversed",
            409
        );
    }

    if (original.status !== "POSTED") {
        throw new FinancePostingError(
            "Only posted journal entries can be reversed",
            409
        );
    }

    if (original.reversalOfId) {
        throw new FinancePostingError(
            "A reversal journal cannot itself be reversed",
            409
        );
    }

    const lines = await tx
        .select()
        .from(financeJournalLines)
        .where(
            and(
                eq(financeJournalLines.tenantId, input.tenantId),
                eq(financeJournalLines.journalId, original.id)
            )
        )
        .orderBy(asc(financeJournalLines.createdAt));

    if (lines.length === 0) {
        throw new FinancePostingError(
            "Journal entry has no lines",
            400
        );
    }

    const entryDate =
        input.entryDate ?? new Date().toISOString().slice(0, 10);

    const voucherNumber = await nextVoucherNumber(
        tx,
        input.tenantId,
        original.voucherType as VoucherType,
        entryDate
    );

    const [draftReversal] = await tx
        .insert(financeJournals)
        .values({
            tenantId: input.tenantId,
            voucherNumber,
            voucherType: original.voucherType,
            entryDate,
            narration:
                input.narration?.trim() ||
                `Reversal of ${original.voucherNumber}`,
            referenceType: null,
            referenceId: null,
            status: "DRAFT",
            reversalOfId: original.id,
            totalDebit: original.totalDebit,
            totalCredit: original.totalCredit,
            postedBy: null,
            postedAt: null,
        })
        .returning();

    if (!draftReversal) {
        throw new FinancePostingError(
            "Failed to create reversal entry",
            500
        );
    }

    await tx.insert(financeJournalLines).values(
        lines.map((line) => ({
            tenantId: input.tenantId,
            journalId: draftReversal.id,
            accountId: line.accountId,
            debit: line.credit,
            credit: line.debit,
            description: line.description
                ? `Reversal: ${line.description}`
                : "Reversal",
        }))
    );

    const [reversal] = await tx
        .update(financeJournals)
        .set({
            status: "POSTED",
            postedBy: input.userId ?? null,
            postedAt: new Date(),
            updatedAt: new Date(),
        })
        .where(
            and(
                eq(financeJournals.id, draftReversal.id),
                eq(financeJournals.tenantId, input.tenantId)
            )
        )
        .returning();

    if (!reversal) {
        throw new FinancePostingError(
            "Failed to post reversal entry",
            500
        );
    }

    await tx
        .update(financeJournals)
        .set({ status: "REVERSED", updatedAt: new Date() })
        .where(
            and(
                eq(financeJournals.id, original.id),
                eq(financeJournals.tenantId, input.tenantId)
            )
        );

    await writeFinanceAudit(
        tx,
        {
            tenantId: input.tenantId,
            userId: input.userId,
            ipAddress: input.ipAddress,
            userAgent: input.userAgent,
        },
        {
            action: "REVERSE",
            resource: "finance_journal",
            resourceId: original.id,
            oldValues: {
                status: original.status,
                voucherNumber: original.voucherNumber,
            },
            newValues: {
                status: "REVERSED",
                reversalJournalId: reversal.id,
                reversalVoucherNumber: reversal.voucherNumber,
            },
        }
    );

    return { journal: reversal, reversedJournalId: original.id };
}