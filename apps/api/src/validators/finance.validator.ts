import { z } from "zod";

import {
    minorUnitsToDecimalString,
    parseMoneyToMinorUnits,
} from "../utils/money.utils.js";

const dateSchema = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
    .refine((value) => {
        const parsed = new Date(`${value}T00:00:00.000Z`);

        return (
            !Number.isNaN(parsed.getTime()) &&
            parsed.toISOString().slice(0, 10) === value
        );
    }, "Date is invalid");

const optionalDateSchema = z.preprocess(
    (value) => {
        if (value === null || value === undefined) {
            return undefined;
        }

        if (typeof value === "string" && value.trim() === "") {
            return undefined;
        }

        return value;
    },
    dateSchema.optional()
);

function optionalText(maxLength: number, label: string) {
    return z.preprocess(
        (value) => {
            if (value === null || value === undefined) {
                return undefined;
            }

            if (typeof value === "string") {
                const trimmed = value.trim();
                return trimmed.length === 0 ? undefined : trimmed;
            }

            return value;
        },
        z
            .string()
            .max(
                maxLength,
                `${label} must be at most ${maxLength} characters`
            )
            .optional()
    );
}

// Like optionalText, but an empty string explicitly clears an existing
// value. Used by update endpoints where `null` means "remove".
function clearableText(maxLength: number, label: string) {
    return z.preprocess(
        (value) => {
            if (value === null || value === undefined) {
                return value;
            }

            if (typeof value === "string") {
                const trimmed = value.trim();
                return trimmed.length === 0 ? null : trimmed;
            }

            return value;
        },
        z
            .string()
            .max(
                maxLength,
                `${label} must be at most ${maxLength} characters`
            )
            .nullable()
            .optional()
    );
}

function normalizeMoney(value: unknown): string | null {
    const minor = parseMoneyToMinorUnits(value);

    return minor === null ? null : minorUnitsToDecimalString(minor);
}

const moneySchema = z
    .union([z.string(), z.number()])
    .refine(
        (value) => parseMoneyToMinorUnits(value) !== null,
        "Amount must be a non-negative number with at most 2 decimals"
    )
    .transform((value) => normalizeMoney(value) as string);

const positiveMoneySchema = z
    .union([z.string(), z.number()])
    .refine(
        (value) => {
            const minor = parseMoneyToMinorUnits(value);
            return minor !== null && minor > 0n;
        },
        "Amount must be greater than zero with at most 2 decimals"
    )
    .transform((value) => normalizeMoney(value) as string);

const optionalMoneySchema = z
    .union([z.string(), z.number()])
    .refine(
        (value) => {
            const minor = parseMoneyToMinorUnits(value);
            return minor !== null && minor >= 0n;
        },
        "Amount must be a non-negative number with at most 2 decimals"
    )
    .transform((value) => normalizeMoney(value) as string);

export const financeIdParamsSchema = z.object({
    id: z.string().uuid("Invalid finance record ID"),
});

const paginationFields = {
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
};

const searchField = z
    .string()
    .trim()
    .max(150, "Search must be 150 characters or fewer")
    .optional();

const booleanQuery = z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional();

// --------------------------------------------------
// Chart of accounts
// --------------------------------------------------

export const createFinanceAccountSchema = z.object({
    code: z
        .string()
        .trim()
        .min(1, "Account code is required")
        .max(30, "Account code must be 30 characters or fewer"),
    name: z
        .string()
        .trim()
        .min(1, "Account name is required")
        .max(150, "Account name must be 150 characters or fewer"),
    type: z.enum(["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"]),
    parentId: z.string().uuid("Invalid parent account ID").optional().nullable(),
    isCash: z.boolean().optional(),
    openingBalance: moneySchema.optional(),
    openingDate: optionalDateSchema,
    description: optionalText(2000, "Description"),
});

export const updateFinanceAccountSchema = createFinanceAccountSchema
    .partial()
    .extend({
        isActive: z.boolean().optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field is required"
    );

export const financeStatusSchema = z.object({
    isActive: z.boolean(),
});

export const financeAccountListQuerySchema = z.object({
    ...paginationFields,
    type: z
        .enum(["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"])
        .optional(),
    isActive: booleanQuery,
    search: searchField,
});

// --------------------------------------------------
// Categories
// --------------------------------------------------

export const createFinanceCategorySchema = z.object({
    kind: z.enum(["INCOME", "EXPENSE"]),
    name: z
        .string()
        .trim()
        .min(1, "Category name is required")
        .max(150, "Category name must be 150 characters or fewer"),
    accountId: z.string().uuid("Invalid account ID").optional().nullable(),
    description: optionalText(2000, "Description"),
});

export const updateFinanceCategorySchema = createFinanceCategorySchema
    .partial()
    .extend({
        isActive: z.boolean().optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field is required"
    );

export const financeCategoryListQuerySchema = z.object({
    ...paginationFields,
    kind: z.enum(["INCOME", "EXPENSE"]).optional(),
    isActive: booleanQuery,
    search: searchField,
});

// --------------------------------------------------
// Income
// --------------------------------------------------

const paymentModeSchema = z.enum([
    "CASH",
    "BANK",
    "UPI",
    "CHEQUE",
    "CARD",
    "OTHER",
]);

export const createFinanceIncomeSchema = z.object({
    categoryId: z.string().uuid("Invalid income category ID"),
    amount: positiveMoneySchema,
    incomeDate: dateSchema,
    paymentMode: paymentModeSchema,
    bankAccountId: z.string().uuid("Invalid bank account ID").optional().nullable(),
    referenceNumber: optionalText(100, "Reference number"),
    description: optionalText(2000, "Description"),
    receiptKey: optionalText(500, "Receipt key"),
});

export const updateFinanceIncomeSchema = z
    .object({
        categoryId: z.string().uuid("Invalid income category ID").optional(),
        amount: positiveMoneySchema.optional(),
        incomeDate: dateSchema.optional(),
        paymentMode: paymentModeSchema.optional(),
        bankAccountId: z
            .string()
            .uuid("Invalid bank account ID")
            .nullable()
            .optional(),
        referenceNumber: clearableText(100, "Reference number"),
        description: clearableText(2000, "Description"),
        receiptKey: clearableText(500, "Receipt key"),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field is required"
    );

export const financeIncomeListQuerySchema = z.object({
    ...paginationFields,
    categoryId: z.string().uuid("Invalid income category ID").optional(),
    status: z.enum(["POSTED", "REVERSED", "VOID"]).optional(),
    paymentMode: paymentModeSchema.optional(),
    fromDate: dateSchema.optional(),
    toDate: dateSchema.optional(),
    search: searchField,
});

// --------------------------------------------------
// Expenses
// --------------------------------------------------

export const createFinanceExpenseSchema = z.object({
    categoryId: z.string().uuid("Invalid expense category ID"),
    amount: positiveMoneySchema,
    expenseDate: dateSchema,
    paymentMode: paymentModeSchema,
    bankAccountId: z.string().uuid("Invalid bank account ID").optional().nullable(),
    vendorName: optionalText(150, "Vendor name"),
    invoiceNumber: optionalText(100, "Invoice number"),
    description: optionalText(2000, "Description"),
    receiptKey: optionalText(500, "Receipt key"),
});

export const updateFinanceExpenseSchema = createFinanceExpenseSchema
    .partial()
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field is required"
    );

export const financeExpenseDecisionSchema = z.object({
    reason: optionalText(1000, "Reason"),
});

export const financeExpenseListQuerySchema = z.object({
    ...paginationFields,
    categoryId: z.string().uuid("Invalid expense category ID").optional(),
    approvalStatus: z
        .enum(["PENDING", "APPROVED", "REJECTED"])
        .optional(),
    status: z.enum(["DRAFT", "POSTED", "REVERSED", "VOID"]).optional(),
    paymentMode: paymentModeSchema.optional(),
    fromDate: dateSchema.optional(),
    toDate: dateSchema.optional(),
    search: searchField,
});

// --------------------------------------------------
// Journals
// --------------------------------------------------

const journalLineSchema = z.object({
    accountId: z.string().uuid("Invalid account ID"),
    debit: optionalMoneySchema.optional(),
    credit: optionalMoneySchema.optional(),
    description: optionalText(500, "Line description"),
});

export const createFinanceJournalSchema = z.object({
    voucherType: z.enum(["RECEIPT", "PAYMENT", "CONTRA", "JOURNAL"]),
    entryDate: dateSchema,
    narration: optionalText(2000, "Narration"),
    lines: z
        .array(journalLineSchema)
        .min(2, "A journal entry requires at least two lines")
        .max(200, "Too many journal lines"),
});

export const reverseFinanceJournalSchema = z.object({
    entryDate: dateSchema.optional(),
    narration: optionalText(2000, "Narration"),
});

export const financeJournalListQuerySchema = z.object({
    ...paginationFields,
    voucherType: z
        .enum(["RECEIPT", "PAYMENT", "CONTRA", "JOURNAL"])
        .optional(),
    status: z.enum(["DRAFT", "POSTED", "REVERSED"]).optional(),
    referenceType: z
        .enum([
            "INCOME",
            "EXPENSE",
            "FEE_PAYMENT",
            "BANK_TRANSACTION",
            "MANUAL",
        ])
        .optional(),
    fromDate: dateSchema.optional(),
    toDate: dateSchema.optional(),
    search: searchField,
});

// --------------------------------------------------
// Bank accounts and transactions
// --------------------------------------------------

export const createFinanceBankAccountSchema = z.object({
    bankName: z
        .string()
        .trim()
        .min(1, "Bank name is required")
        .max(150, "Bank name must be 150 characters or fewer"),
    accountName: z
        .string()
        .trim()
        .min(1, "Account name is required")
        .max(150, "Account name must be 150 characters or fewer"),
    accountNumber: z
        .string()
        .trim()
        .regex(/^\d{4,20}$/, "Account number must contain 4 to 20 digits"),
    branch: optionalText(150, "Branch"),
    ifsc: z
        .preprocess(
            (value) => {
                if (value === null || value === undefined) {
                    return undefined;
                }

                const trimmed = String(value).trim().toUpperCase();
                return trimmed.length === 0 ? undefined : trimmed;
            },
            z
                .string()
                .regex(
                    /^[A-Z]{4}0[A-Z0-9]{6}$/,
                    "IFSC must be a valid 11-character code"
                )
                .optional()
        ),
    openingBalance: moneySchema.optional(),
    openingDate: optionalDateSchema,
    accountId: z.string().uuid("Invalid ledger account ID").optional(),
    isActive: z.boolean().optional(),
});

export const updateFinanceBankAccountSchema = z
    .object({
        bankName: createFinanceBankAccountSchema.shape.bankName.optional(),
        accountName:
            createFinanceBankAccountSchema.shape.accountName.optional(),
        branch: optionalText(150, "Branch"),
        ifsc: createFinanceBankAccountSchema.shape.ifsc,
        isActive: z.boolean().optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field is required"
    );

export const createFinanceBankTransactionSchema = z.object({
    bankAccountId: z.string().uuid("Invalid bank account ID"),
    transactionDate: dateSchema,
    type: z.enum(["DEPOSIT", "WITHDRAWAL", "TRANSFER_IN", "TRANSFER_OUT"]),
    amount: positiveMoneySchema,
    reference: optionalText(100, "Reference"),
    description: optionalText(2000, "Description"),
});

export const financeBankAccountListQuerySchema = z.object({
    ...paginationFields,
    isActive: booleanQuery,
    search: searchField,
});

export const financeBankTransactionListQuerySchema = z.object({
    ...paginationFields,
    bankAccountId: z.string().uuid("Invalid bank account ID").optional(),
    type: z
        .enum(["DEPOSIT", "WITHDRAWAL", "TRANSFER_IN", "TRANSFER_OUT"])
        .optional(),
    isReconciled: booleanQuery,
    fromDate: dateSchema.optional(),
    toDate: dateSchema.optional(),
    search: searchField,
});

export const createFinanceReconciliationSchema = z.object({
    bankAccountId: z.string().uuid("Invalid bank account ID"),
    statementDate: dateSchema,
    statementBalance: moneySchema,
    transactionIds: z
        .array(z.string().uuid("Invalid bank transaction ID"))
        .max(500, "Too many transactions in one reconciliation")
        .optional(),
    notes: optionalText(2000, "Notes"),
});

export const financeReconciliationListQuerySchema = z.object({
    ...paginationFields,
    bankAccountId: z.string().uuid("Invalid bank account ID").optional(),
    status: z.enum(["OPEN", "RECONCILED"]).optional(),
    fromDate: dateSchema.optional(),
    toDate: dateSchema.optional(),
});

// --------------------------------------------------
// Fee collection posting
// --------------------------------------------------

export const postFeeCollectionsSchema = z.object({
    paymentIds: z
        .array(z.string().uuid("Invalid fee payment ID"))
        .min(1, "Select at least one fee collection")
        .max(200, "Too many fee collections in one request"),
});

export const financeFeeCollectionListQuerySchema = z.object({
    ...paginationFields,
    studentId: z.string().uuid("Invalid student ID").optional(),
    posted: booleanQuery,
    fromDate: dateSchema.optional(),
    toDate: dateSchema.optional(),
    search: searchField,
});

// --------------------------------------------------
// Audit
// --------------------------------------------------

export const financePeriodQuerySchema = z.object({
    fromDate: dateSchema.optional(),
    toDate: dateSchema.optional(),
});

export const financeAuditListQuerySchema = z.object({
    ...paginationFields,
    resource: z
        .enum([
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
        ])
        .optional(),
    resourceId: z.string().max(255).optional(),
    action: z.string().trim().max(100).optional(),
    fromDate: dateSchema.optional(),
    toDate: dateSchema.optional(),
});

export type CreateFinanceAccountInput = z.infer<
    typeof createFinanceAccountSchema
>;
export type UpdateFinanceAccountInput = z.infer<
    typeof updateFinanceAccountSchema
>;
export type CreateFinanceCategoryInput = z.infer<
    typeof createFinanceCategorySchema
>;
export type UpdateFinanceCategoryInput = z.infer<
    typeof updateFinanceCategorySchema
>;
export type CreateFinanceIncomeInput = z.infer<
    typeof createFinanceIncomeSchema
>;
export type UpdateFinanceIncomeInput = z.infer<
    typeof updateFinanceIncomeSchema
>;
export type CreateFinanceExpenseInput = z.infer<
    typeof createFinanceExpenseSchema
>;
export type UpdateFinanceExpenseInput = z.infer<
    typeof updateFinanceExpenseSchema
>;
export type CreateFinanceJournalInput = z.infer<
    typeof createFinanceJournalSchema
>;
export type CreateFinanceBankAccountInput = z.infer<
    typeof createFinanceBankAccountSchema
>;
export type UpdateFinanceBankAccountInput = z.infer<
    typeof updateFinanceBankAccountSchema
>;
export type CreateFinanceBankTransactionInput = z.infer<
    typeof createFinanceBankTransactionSchema
>;
export type CreateFinanceReconciliationInput = z.infer<
    typeof createFinanceReconciliationSchema
>;
export type PostFeeCollectionsInput = z.infer<
    typeof postFeeCollectionsSchema
>;
