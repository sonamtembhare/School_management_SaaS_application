import { Router } from "express";

import { authMiddleware } from "../middleware/auth.middleware.js";
import {
    authorizeAnyPermissions,
    authorizePermissions,
} from "../middleware/permission.middleware.js";
import {
    validate,
    validateParams,
    validateQuery,
} from "../middleware/validate.middleware.js";

import {
    approveFinanceExpense,
    createFinanceExpense,
    getFinanceExpenseById,
    getFinanceExpenses,
    postFinanceExpense,
    rejectFinanceExpense,
    reverseFinanceExpense,
    updateFinanceExpense,
} from "../controllers/finance-expense.controller.js";
import {
    createFinanceAccount,
    deleteFinanceAccount,
    getFinanceAccountById,
    getFinanceAccounts,
    updateFinanceAccount,
    updateFinanceAccountStatus,
} from "../controllers/finance-account.controller.js";
import {
    createFinanceCategory,
    deleteFinanceCategory,
    getFinanceCategories,
    updateFinanceCategory,
    updateFinanceCategoryStatus,
} from "../controllers/finance-category.controller.js";
import {
    createFinanceIncome,
    getFinanceIncome,
    getFinanceIncomeById,
    reverseFinanceIncome,
    updateFinanceIncome,
} from "../controllers/finance-income.controller.js";
import {
    createFinanceJournal,
    getFinanceJournalById,
    getFinanceJournals,
    reverseFinanceJournal,
} from "../controllers/finance-journal.controller.js";
import {
    createFinanceBankAccount,
    getFinanceBankAccountById,
    getFinanceBankAccounts,
    updateFinanceBankAccount,
    updateFinanceBankAccountStatus,
} from "../controllers/finance-bank-account.controller.js";
import {
    createFinanceBankTransaction,
    getFinanceBankTransactions,
} from "../controllers/finance-bank-transaction.controller.js";
import {
    createFinanceReconciliation,
    getFinanceReconciliationById,
    getFinanceReconciliations,
} from "../controllers/finance-bank-reconciliation.controller.js";
import {
    getFinanceFeeCollections,
    postFinanceFeeCollections,
} from "../controllers/finance-fee-collection.controller.js";
import {
    getFinanceSummary,
    getFinanceTrialBalance,
} from "../controllers/finance-report.controller.js";
import { getFinanceAuditLog } from "../controllers/finance-audit.controller.js";
import { setupFinance } from "../controllers/finance-setup.controller.js";
import {
    createFinanceAccountSchema,
    createFinanceBankAccountSchema,
    createFinanceBankTransactionSchema,
    createFinanceCategorySchema,
    createFinanceExpenseSchema,
    createFinanceIncomeSchema,
    createFinanceJournalSchema,
    createFinanceReconciliationSchema,
    financeAccountListQuerySchema,
    financeAuditListQuerySchema,
    financeBankAccountListQuerySchema,
    financeBankTransactionListQuerySchema,
    financeCategoryListQuerySchema,
    financeExpenseDecisionSchema,
    financeExpenseListQuerySchema,
    financeFeeCollectionListQuerySchema,
    financeIdParamsSchema,
    financeIncomeListQuerySchema,
    financeJournalListQuerySchema,
    financePeriodQuerySchema,
    financeReconciliationListQuerySchema,
    financeStatusSchema,
    postFeeCollectionsSchema,
    reverseFinanceJournalSchema,
    updateFinanceAccountSchema,
    updateFinanceBankAccountSchema,
    updateFinanceCategorySchema,
    updateFinanceExpenseSchema,
    updateFinanceIncomeSchema,
} from "../validators/finance.validator.js";

const router = Router();

router.use(authMiddleware);

// --------------------------------------------------
// Setup
// --------------------------------------------------

router.post(
    "/setup",
    authorizePermissions("finance:manage"),
    setupFinance
);

// --------------------------------------------------
// Chart of accounts
// --------------------------------------------------

router.get(
    "/accounts",
    authorizePermissions("finance:read"),
    validateQuery(financeAccountListQuerySchema),
    getFinanceAccounts
);

router.get(
    "/accounts/:id",
    authorizePermissions("finance:read"),
    validateParams(financeIdParamsSchema),
    getFinanceAccountById
);

router.post(
    "/accounts",
    authorizePermissions("finance:update"),
    validate(createFinanceAccountSchema),
    createFinanceAccount
);

router.put(
    "/accounts/:id",
    authorizePermissions("finance:update"),
    validateParams(financeIdParamsSchema),
    validate(updateFinanceAccountSchema),
    updateFinanceAccount
);

router.patch(
    "/accounts/:id/status",
    authorizePermissions("finance:update"),
    validateParams(financeIdParamsSchema),
    validate(financeStatusSchema),
    updateFinanceAccountStatus
);

router.delete(
    "/accounts/:id",
    authorizePermissions("finance:delete"),
    validateParams(financeIdParamsSchema),
    deleteFinanceAccount
);

// --------------------------------------------------
// Categories
// --------------------------------------------------

router.get(
    "/categories",
    authorizePermissions("finance:read"),
    validateQuery(financeCategoryListQuerySchema),
    getFinanceCategories
);

router.post(
    "/categories",
    authorizePermissions("finance:update"),
    validate(createFinanceCategorySchema),
    createFinanceCategory
);

router.put(
    "/categories/:id",
    authorizePermissions("finance:update"),
    validateParams(financeIdParamsSchema),
    validate(updateFinanceCategorySchema),
    updateFinanceCategory
);

router.patch(
    "/categories/:id/status",
    authorizePermissions("finance:update"),
    validateParams(financeIdParamsSchema),
    validate(financeStatusSchema),
    updateFinanceCategoryStatus
);

router.delete(
    "/categories/:id",
    authorizePermissions("finance:delete"),
    validateParams(financeIdParamsSchema),
    deleteFinanceCategory
);

// --------------------------------------------------
// Income
// --------------------------------------------------

router.get(
    "/income",
    authorizePermissions("finance:read"),
    validateQuery(financeIncomeListQuerySchema),
    getFinanceIncome
);

router.get(
    "/income/:id",
    authorizePermissions("finance:read"),
    validateParams(financeIdParamsSchema),
    getFinanceIncomeById
);

router.post(
    "/income",
    authorizePermissions("finance:create"),
    validate(createFinanceIncomeSchema),
    createFinanceIncome
);

router.put(
    "/income/:id",
    authorizePermissions("finance:update"),
    validateParams(financeIdParamsSchema),
    validate(updateFinanceIncomeSchema),
    updateFinanceIncome
);

router.post(
    "/income/:id/reverse",
    authorizePermissions("finance:approve"),
    validateParams(financeIdParamsSchema),
    validate(reverseFinanceJournalSchema),
    reverseFinanceIncome
);

// --------------------------------------------------
// Expenses / approval workflow
// --------------------------------------------------

router.get(
    "/expenses",
    authorizePermissions("finance:read"),
    validateQuery(financeExpenseListQuerySchema),
    getFinanceExpenses
);

router.get(
    "/expenses/:id",
    authorizePermissions("finance:read"),
    validateParams(financeIdParamsSchema),
    getFinanceExpenseById
);

router.post(
    "/expenses",
    authorizePermissions("finance:create"),
    validate(createFinanceExpenseSchema),
    createFinanceExpense
);

router.put(
    "/expenses/:id",
    authorizeAnyPermissions("finance:create", "finance:update"),
    validateParams(financeIdParamsSchema),
    validate(updateFinanceExpenseSchema),
    updateFinanceExpense
);

router.post(
    "/expenses/:id/approve",
    authorizePermissions("finance:approve"),
    validateParams(financeIdParamsSchema),
    approveFinanceExpense
);

router.post(
    "/expenses/:id/reject",
    authorizePermissions("finance:approve"),
    validateParams(financeIdParamsSchema),
    validate(financeExpenseDecisionSchema),
    rejectFinanceExpense
);

router.post(
    "/expenses/:id/post",
    authorizePermissions("finance:approve"),
    validateParams(financeIdParamsSchema),
    postFinanceExpense
);

router.post(
    "/expenses/:id/reverse",
    authorizePermissions("finance:approve"),
    validateParams(financeIdParamsSchema),
    validate(reverseFinanceJournalSchema),
    reverseFinanceExpense
);

// --------------------------------------------------
// Journals
// --------------------------------------------------

router.get(
    "/journals",
    authorizePermissions("finance:read"),
    validateQuery(financeJournalListQuerySchema),
    getFinanceJournals
);

router.get(
    "/journals/:id",
    authorizePermissions("finance:read"),
    validateParams(financeIdParamsSchema),
    getFinanceJournalById
);

router.post(
    "/journals",
    authorizePermissions("finance:approve"),
    validate(createFinanceJournalSchema),
    createFinanceJournal
);

router.post(
    "/journals/:id/reverse",
    authorizePermissions("finance:approve"),
    validateParams(financeIdParamsSchema),
    validate(reverseFinanceJournalSchema),
    reverseFinanceJournal
);

// --------------------------------------------------
// Bank accounts
// --------------------------------------------------

router.get(
    "/bank-accounts",
    authorizePermissions("finance:read"),
    validateQuery(financeBankAccountListQuerySchema),
    getFinanceBankAccounts
);

router.get(
    "/bank-accounts/:id",
    authorizePermissions("finance:read"),
    validateParams(financeIdParamsSchema),
    getFinanceBankAccountById
);

router.post(
    "/bank-accounts",
    authorizePermissions("finance:update"),
    validate(createFinanceBankAccountSchema),
    createFinanceBankAccount
);

router.put(
    "/bank-accounts/:id",
    authorizePermissions("finance:update"),
    validateParams(financeIdParamsSchema),
    validate(updateFinanceBankAccountSchema),
    updateFinanceBankAccount
);

router.patch(
    "/bank-accounts/:id/status",
    authorizePermissions("finance:update"),
    validateParams(financeIdParamsSchema),
    validate(financeStatusSchema),
    updateFinanceBankAccountStatus
);

// --------------------------------------------------
// Bank transactions
// --------------------------------------------------

router.get(
    "/bank-transactions",
    authorizePermissions("finance:read"),
    validateQuery(financeBankTransactionListQuerySchema),
    getFinanceBankTransactions
);

router.post(
    "/bank-transactions",
    authorizePermissions("finance:create"),
    validate(createFinanceBankTransactionSchema),
    createFinanceBankTransaction
);

// --------------------------------------------------
// Bank reconciliations
// --------------------------------------------------

router.get(
    "/reconciliations",
    authorizePermissions("finance:read"),
    validateQuery(financeReconciliationListQuerySchema),
    getFinanceReconciliations
);

router.get(
    "/reconciliations/:id",
    authorizePermissions("finance:read"),
    validateParams(financeIdParamsSchema),
    getFinanceReconciliationById
);

router.post(
    "/reconciliations",
    authorizePermissions("finance:approve"),
    validate(createFinanceReconciliationSchema),
    createFinanceReconciliation
);

// --------------------------------------------------
// Fee collections
// --------------------------------------------------

router.get(
    "/fee-collections",
    authorizePermissions("finance:read"),
    validateQuery(financeFeeCollectionListQuerySchema),
    getFinanceFeeCollections
);

router.post(
    "/fee-collections/post",
    authorizePermissions("finance:approve"),
    validate(postFeeCollectionsSchema),
    postFinanceFeeCollections
);

// --------------------------------------------------
// Reports and audit
// --------------------------------------------------

router.get(
    "/reports/summary",
    authorizePermissions("finance:read"),
    validateQuery(financePeriodQuerySchema),
    getFinanceSummary
);

router.get(
    "/reports/trial-balance",
    authorizePermissions("finance:read"),
    validateQuery(financePeriodQuerySchema),
    getFinanceTrialBalance
);

router.get(
    "/audit",
    authorizePermissions("finance:manage"),
    validateQuery(financeAuditListQuerySchema),
    getFinanceAuditLog
);

export default router;
