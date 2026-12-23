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

import {
    financeAccounts,
    financeBankAccounts,
    financeBankTransactions,
    financeCategories,
    financeExpenses,
    financeIncome,
    financeJournalLines,
    financeJournals,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";
import {
    getFinanceContext,
    sendFinanceError,
} from "../services/finance/common.service.js";
import {
    minorUnitsToDecimalString,
    parseMoneyToMinorUnits,
} from "../utils/money.utils.js";

type PeriodQuery = {
    fromDate?: string;
    toDate?: string;
};

const POSTED_JOURNAL_STATUSES = ["POSTED", "REVERSED"] as const;

export async function getFinanceSummary(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const query = res.locals.validatedQuery as PeriodQuery;
        const db = getDatabase();

        const incomeConditions = [
            eq(financeIncome.tenantId, context.tenantId),
            eq(financeIncome.status, "POSTED"),
        ];
        const expenseConditions = [
            eq(financeExpenses.tenantId, context.tenantId),
            eq(financeExpenses.status, "POSTED"),
        ];
        const pendingExpenseConditions = [
            eq(financeExpenses.tenantId, context.tenantId),
            eq(financeExpenses.status, "DRAFT"),
            eq(financeExpenses.approvalStatus, "PENDING"),
        ];

        if (query.fromDate) {
            incomeConditions.push(
                gte(financeIncome.incomeDate, query.fromDate)
            );
            expenseConditions.push(
                gte(financeExpenses.expenseDate, query.fromDate)
            );
            pendingExpenseConditions.push(
                gte(financeExpenses.expenseDate, query.fromDate)
            );
        }

        if (query.toDate) {
            incomeConditions.push(
                lte(financeIncome.incomeDate, query.toDate)
            );
            expenseConditions.push(
                lte(financeExpenses.expenseDate, query.toDate)
            );
            pendingExpenseConditions.push(
                lte(financeExpenses.expenseDate, query.toDate)
            );
        }

        const accountBalance = sql<string>`coalesce(sum(
            case
                when ${financeJournals.id} is not null
                then ${financeJournalLines.debit} - ${financeJournalLines.credit}
                else 0
            end
        ), 0)`;

        const bankBalanceExpression = (toDate?: string) =>
            sql<string>`(
                ${financeBankAccounts.openingBalance} + coalesce((
                    select sum(
                        case
                            when ${financeBankTransactions.type} in ('DEPOSIT', 'TRANSFER_IN')
                            then ${financeBankTransactions.amount}
                            when ${financeBankTransactions.type} in ('WITHDRAWAL', 'TRANSFER_OUT')
                            then -${financeBankTransactions.amount}
                            else 0
                        end
                    )
                    from ${financeBankTransactions}
                    where ${financeBankTransactions.tenantId} = ${context.tenantId}
                      and ${financeBankTransactions.bankAccountId} = ${financeBankAccounts.id}
                      ${
                          toDate
                              ? sql`and ${financeBankTransactions.transactionDate} <= ${toDate}`
                              : sql``
                      }
                ), 0)
            )`;

        const [
            [incomeTotal],
            [expenseTotal],
            [pendingExpenseTotal],
            incomeByCategory,
            expenseByCategory,
            incomeByMonth,
            expenseByMonth,
            accountBalances,
            bankAccounts,
            recentIncome,
            recentExpenses,
        ] = await Promise.all([
            db
                .select({
                    total: sql<string>`coalesce(sum(${financeIncome.amount}), 0)`,
                    count: sql<number>`count(*)::int`,
                })
                .from(financeIncome)
                .where(and(...incomeConditions)),
            db
                .select({
                    total: sql<string>`coalesce(sum(${financeExpenses.amount}), 0)`,
                    count: sql<number>`count(*)::int`,
                })
                .from(financeExpenses)
                .where(and(...expenseConditions)),
            db
                .select({
                    total: sql<string>`coalesce(sum(${financeExpenses.amount}), 0)`,
                    count: sql<number>`count(*)::int`,
                })
                .from(financeExpenses)
                .where(and(...pendingExpenseConditions)),
            db
                .select({
                    categoryId: financeIncome.categoryId,
                    categoryName: financeCategories.name,
                    total: sql<string>`coalesce(sum(${financeIncome.amount}), 0)`,
                    count: sql<number>`count(*)::int`,
                })
                .from(financeIncome)
                .innerJoin(
                    financeCategories,
                    and(
                        eq(
                            financeIncome.categoryId,
                            financeCategories.id
                        ),
                        eq(
                            financeCategories.tenantId,
                            context.tenantId
                        )
                    )
                )
                .where(and(...incomeConditions))
                .groupBy(
                    financeIncome.categoryId,
                    financeCategories.name
                )
                .orderBy(desc(sql`sum(${financeIncome.amount})`)),
            db
                .select({
                    categoryId: financeExpenses.categoryId,
                    categoryName: financeCategories.name,
                    total: sql<string>`coalesce(sum(${financeExpenses.amount}), 0)`,
                    count: sql<number>`count(*)::int`,
                })
                .from(financeExpenses)
                .innerJoin(
                    financeCategories,
                    and(
                        eq(
                            financeExpenses.categoryId,
                            financeCategories.id
                        ),
                        eq(
                            financeCategories.tenantId,
                            context.tenantId
                        )
                    )
                )
                .where(and(...expenseConditions))
                .groupBy(
                    financeExpenses.categoryId,
                    financeCategories.name
                )
                .orderBy(desc(sql`sum(${financeExpenses.amount})`)),
            db
                .select({
                    month: sql<string>`to_char(${financeIncome.incomeDate}, 'YYYY-MM')`,
                    total: sql<string>`coalesce(sum(${financeIncome.amount}), 0)`,
                })
                .from(financeIncome)
                .where(and(...incomeConditions))
                .groupBy(
                    sql`to_char(${financeIncome.incomeDate}, 'YYYY-MM')`
                )
                .orderBy(
                    asc(
                        sql`to_char(${financeIncome.incomeDate}, 'YYYY-MM')`
                    )
                ),
            db
                .select({
                    month: sql<string>`to_char(${financeExpenses.expenseDate}, 'YYYY-MM')`,
                    total: sql<string>`coalesce(sum(${financeExpenses.amount}), 0)`,
                })
                .from(financeExpenses)
                .where(and(...expenseConditions))
                .groupBy(
                    sql`to_char(${financeExpenses.expenseDate}, 'YYYY-MM')`
                )
                .orderBy(
                    asc(
                        sql`to_char(${financeExpenses.expenseDate}, 'YYYY-MM')`
                    )
                ),
            db
                .select({
                    id: financeAccounts.id,
                    code: financeAccounts.code,
                    name: financeAccounts.name,
                    type: financeAccounts.type,
                    isCash: financeAccounts.isCash,
                    balance: accountBalance,
                })
                .from(financeAccounts)
                .leftJoin(
                    financeJournalLines,
                    and(
                        eq(
                            financeJournalLines.accountId,
                            financeAccounts.id
                        ),
                        eq(
                            financeJournalLines.tenantId,
                            context.tenantId
                        )
                    )
                )
                .leftJoin(
                    financeJournals,
                    and(
                        eq(
                            financeJournalLines.journalId,
                            financeJournals.id
                        ),
                        eq(
                            financeJournals.tenantId,
                            context.tenantId
                        ),
                        inArray(
                            financeJournals.status,
                            [...POSTED_JOURNAL_STATUSES]
                        )
                    )
                )
                .where(
                    eq(financeAccounts.tenantId, context.tenantId)
                )
                .groupBy(
                    financeAccounts.id,
                    financeAccounts.code,
                    financeAccounts.name,
                    financeAccounts.type,
                    financeAccounts.isCash
                )
                .orderBy(asc(financeAccounts.code)),
            db
                .select({
                    id: financeBankAccounts.id,
                    bankName: financeBankAccounts.bankName,
                    accountName: financeBankAccounts.accountName,
                    accountNumberLast4:
                        financeBankAccounts.accountNumberLast4,
                    branch: financeBankAccounts.branch,
                    ifsc: financeBankAccounts.ifsc,
                    accountId: financeBankAccounts.accountId,
                    isActive: financeBankAccounts.isActive,
                    bookBalance:
                        bankBalanceExpression(query.toDate),
                })
                .from(financeBankAccounts)
                .where(
                    eq(financeBankAccounts.tenantId, context.tenantId)
                )
                .orderBy(asc(financeBankAccounts.bankName)),
            db
                .select({
                    id: financeIncome.id,
                    amount: financeIncome.amount,
                    incomeDate: financeIncome.incomeDate,
                    categoryName: financeCategories.name,
                    referenceNumber: financeIncome.referenceNumber,
                    description: financeIncome.description,
                    createdAt: financeIncome.createdAt,
                })
                .from(financeIncome)
                .innerJoin(
                    financeCategories,
                    and(
                        eq(
                            financeIncome.categoryId,
                            financeCategories.id
                        ),
                        eq(
                            financeCategories.tenantId,
                            context.tenantId
                        )
                    )
                )
                .where(and(...incomeConditions))
                .orderBy(
                    desc(financeIncome.incomeDate),
                    desc(financeIncome.createdAt)
                )
                .limit(5),
            db
                .select({
                    id: financeExpenses.id,
                    amount: financeExpenses.amount,
                    expenseDate: financeExpenses.expenseDate,
                    categoryName: financeCategories.name,
                    vendorName: financeExpenses.vendorName,
                    description: financeExpenses.description,
                    approvalStatus: financeExpenses.approvalStatus,
                    status: financeExpenses.status,
                    createdAt: financeExpenses.createdAt,
                })
                .from(financeExpenses)
                .innerJoin(
                    financeCategories,
                    and(
                        eq(
                            financeExpenses.categoryId,
                            financeCategories.id
                        ),
                        eq(
                            financeCategories.tenantId,
                            context.tenantId
                        )
                    )
                )
                .where(eq(financeExpenses.tenantId, context.tenantId))
                .orderBy(
                    desc(financeExpenses.expenseDate),
                    desc(financeExpenses.createdAt)
                )
                .limit(5),
        ]);

        const monthKeys = new Set<string>();

        incomeByMonth.forEach((row) => monthKeys.add(row.month));
        expenseByMonth.forEach((row) => monthKeys.add(row.month));

        const incomeMonthMap = new Map(
            incomeByMonth.map((row) => [row.month, row.total])
        );
        const expenseMonthMap = new Map(
            expenseByMonth.map((row) => [row.month, row.total])
        );

        const monthlyTrend = [...monthKeys]
            .sort()
            .map((month) => ({
                month,
                income: incomeMonthMap.get(month) ?? "0.00",
                expense: expenseMonthMap.get(month) ?? "0.00",
            }));

        const totalIncomeMinor =
            parseMoneyToMinorUnits(incomeTotal?.total ?? "0") ?? 0n;
        const totalExpensesMinor =
            parseMoneyToMinorUnits(expenseTotal?.total ?? "0") ?? 0n;

        return res.status(200).json({
            success: true,
            message: "Finance summary fetched successfully",
            data: {
                period: {
                    fromDate: query.fromDate ?? null,
                    toDate: query.toDate ?? null,
                },
                totals: {
                    income: incomeTotal?.total ?? "0.00",
                    incomeCount: incomeTotal?.count ?? 0,
                    expenses: expenseTotal?.total ?? "0.00",
                    expenseCount: expenseTotal?.count ?? 0,
                    net: minorUnitsToDecimalString(
                        totalIncomeMinor - totalExpensesMinor
                    ),
                    pendingExpenses:
                        pendingExpenseTotal?.total ?? "0.00",
                    pendingExpenseCount:
                        pendingExpenseTotal?.count ?? 0,
                },
                incomeByCategory,
                expenseByCategory,
                monthlyTrend,
                accountBalances,
                bankAccounts,
                recentIncome,
                recentExpenses,
            },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to fetch Finance summary"
        );
    }
}

export async function getFinanceTrialBalance(
    req: Request,
    res: Response
) {
    try {
        const context = getFinanceContext(req);
        const query = res.locals.validatedQuery as PeriodQuery;
        const db = getDatabase();
        const conditions = [
            eq(financeJournalLines.tenantId, context.tenantId),
            eq(financeJournals.tenantId, context.tenantId),
            inArray(financeJournals.status, [
                ...POSTED_JOURNAL_STATUSES,
            ]),
        ];

        if (query.fromDate) {
            conditions.push(
                gte(financeJournals.entryDate, query.fromDate)
            );
        }

        if (query.toDate) {
            conditions.push(
                lte(financeJournals.entryDate, query.toDate)
            );
        }

        const rows = await db
            .select({
                accountId: financeAccounts.id,
                code: financeAccounts.code,
                name: financeAccounts.name,
                type: financeAccounts.type,
                debit: sql<string>`coalesce(sum(${financeJournalLines.debit}), 0)`,
                credit: sql<string>`coalesce(sum(${financeJournalLines.credit}), 0)`,
            })
            .from(financeJournalLines)
            .innerJoin(
                financeJournals,
                and(
                    eq(
                        financeJournalLines.journalId,
                        financeJournals.id
                    ),
                    eq(
                        financeJournals.tenantId,
                        context.tenantId
                    )
                )
            )
            .innerJoin(
                financeAccounts,
                and(
                    eq(
                        financeJournalLines.accountId,
                        financeAccounts.id
                    ),
                    eq(
                        financeAccounts.tenantId,
                        context.tenantId
                    )
                )
            )
            .where(and(...conditions))
            .groupBy(
                financeAccounts.id,
                financeAccounts.code,
                financeAccounts.name,
                financeAccounts.type
            )
            .orderBy(asc(financeAccounts.code));

        let totalDebitMinor = 0n;
        let totalCreditMinor = 0n;

        const accountRows = rows.map((row) => {
            const debitMinor =
                parseMoneyToMinorUnits(row.debit) ?? 0n;
            const creditMinor =
                parseMoneyToMinorUnits(row.credit) ?? 0n;

            totalDebitMinor += debitMinor;
            totalCreditMinor += creditMinor;

            return {
                ...row,
                net: minorUnitsToDecimalString(
                    debitMinor - creditMinor
                ),
            };
        });

        return res.status(200).json({
            success: true,
            message: "Trial balance fetched successfully",
            data: {
                period: {
                    fromDate: query.fromDate ?? null,
                    toDate: query.toDate ?? null,
                },
                accounts: accountRows,
                totals: {
                    debit: minorUnitsToDecimalString(totalDebitMinor),
                    credit:
                        minorUnitsToDecimalString(totalCreditMinor),
                    balanced: totalDebitMinor === totalCreditMinor,
                },
            },
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to fetch trial balance"
        );
    }
}
