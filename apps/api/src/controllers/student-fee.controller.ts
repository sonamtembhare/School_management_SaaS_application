import type { Request, Response } from "express";
import { and, desc, eq, sql } from "drizzle-orm";

import {
    studentFeeAssignments,
    students,
    feeStructures,
    feePayments,
    users,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

const paymentMethods = [
    "CASH",
    "UPI",
    "BANK_TRANSFER",
    "CHEQUE",
] as const;

type PaymentMethod = (typeof paymentMethods)[number];

function isUniqueViolationError(error: unknown): boolean {
    let current: unknown = error;

    while (typeof current === "object" && current !== null) {
        const value = current as {
            code?: unknown;
            cause?: unknown;
        };

        if (value.code === "23505") {
            return true;
        }

        current = value.cause;
    }

    return false;
}

export async function getStudentFeeAssignments(
    req: Request,
    res: Response
) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "Tenant access denied",
            });
        }

        const db = getDatabase();

        const paidAmount = sql<string>`coalesce((
            select sum(${feePayments.amount})
            from ${feePayments}
            where ${feePayments.studentFeeAssignmentId} = ${studentFeeAssignments.id}
              and ${feePayments.tenantId} = ${tenantId}
        ), 0)`;

        const result = await db
            .select({
                id: studentFeeAssignments.id,
                studentId: studentFeeAssignments.studentId,
                studentFirstName: students.firstName,
                studentLastName: students.lastName,
                studentAdmissionNumber: students.admissionNumber,
                feeStructureId: studentFeeAssignments.feeStructureId,
                feeName: feeStructures.feeName,
                amount: studentFeeAssignments.amount,
                paidAmount,
                dueDate: studentFeeAssignments.dueDate,
                status: studentFeeAssignments.status,
                assignedAt: studentFeeAssignments.assignedAt,
            })
            .from(studentFeeAssignments)
            .leftJoin(
                students,
                and(
                    eq(studentFeeAssignments.studentId, students.id),
                    eq(students.tenantId, tenantId)
                )
            )
            .leftJoin(
                feeStructures,
                eq(studentFeeAssignments.feeStructureId, feeStructures.id)
            )
            .where(eq(studentFeeAssignments.tenantId, tenantId));

        return res.status(200).json({
            success: true,
            message: "Student fee assignments fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get student fee assignments error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch student fee assignments",
        });
    }
}

export async function createStudentFeeAssignment(
    req: Request,
    res: Response
) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "Tenant access denied",
            });
        }

        const {
            studentId,
            feeStructureId,
            amount,
            dueDate,
        } = req.body;

        if (!studentId || !feeStructureId || amount === undefined) {
            return res.status(400).json({
                success: false,
                message: "Student, fee structure and amount are required",
            });
        }

        const numericAmount = Number(amount);

        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Amount must be greater than zero",
            });
        }

        const db = getDatabase();

        const [student] = await db
            .select({ id: students.id })
            .from(students)
            .where(
                and(
                    eq(students.id, studentId),
                    eq(students.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found",
            });
        }

        const [feeStructure] = await db
            .select({
                id: feeStructures.id,
                amount: feeStructures.amount,
            })
            .from(feeStructures)
            .where(
                and(
                    eq(feeStructures.id, feeStructureId),
                    eq(feeStructures.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!feeStructure) {
            return res.status(404).json({
                success: false,
                message: "Fee structure not found",
            });
        }

        const [existingAssignment] = await db
            .select({ id: studentFeeAssignments.id })
            .from(studentFeeAssignments)
            .where(
                and(
                    eq(studentFeeAssignments.tenantId, tenantId),
                    eq(studentFeeAssignments.studentId, studentId),
                    eq(
                        studentFeeAssignments.feeStructureId,
                        feeStructureId
                    )
                )
            )
            .limit(1);

        if (existingAssignment) {
            return res.status(409).json({
                success: false,
                message: "This fee is already assigned to this student.",
            });
        }

        const [assignment] = await db
            .insert(studentFeeAssignments)
            .values({
                tenantId,
                studentId,
                feeStructureId,
                amount: numericAmount.toFixed(2),
                dueDate: dueDate || null,
            })
            .returning();

        return res.status(201).json({
            success: true,
            message: "Student fee assigned successfully",
            data: assignment,
        });
    } catch (error) {
        console.error("Create student fee assignment error:", error);

        if (isUniqueViolationError(error)) {
            return res.status(409).json({
                success: false,
                message: "This fee is already assigned to this student.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to assign fee to student",
        });
    }
}

export async function collectStudentFeePayment(
    req: Request,
    res: Response
) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "Tenant access denied",
            });
        }

        const assignmentId = req.params.id;

        if (typeof assignmentId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid fee assignment ID is required",
            });
        }

        const {
            amount,
            paymentMethod,
            transactionReference,
            paymentDate,
        } = req.body;

        const numericAmount = Number(amount);

        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Payment amount must be greater than zero",
            });
        }

        const amountInCents = Math.round(numericAmount * 100);

        if (amountInCents <= 0) {
            return res.status(400).json({
                success: false,
                message: "Payment amount must be greater than zero",
            });
        }

        const normalizedMethod =
            typeof paymentMethod === "string"
                ? paymentMethod.trim().toUpperCase()
                : "";

        if (
            !paymentMethods.includes(
                normalizedMethod as PaymentMethod
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment method",
            });
        }

        const normalizedReference =
            typeof transactionReference === "string"
                ? transactionReference.trim()
                : "";

        if (normalizedReference.length > 255) {
            return res.status(400).json({
                success: false,
                message: "Transaction reference is too long",
            });
        }

        const normalizedPaymentDate =
            typeof paymentDate === "string" && paymentDate
                ? paymentDate
                : new Date().toISOString().slice(0, 10);

        const parsedPaymentDate = new Date(
            `${normalizedPaymentDate}T00:00:00.000Z`
        );

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(normalizedPaymentDate) ||
            Number.isNaN(parsedPaymentDate.getTime()) ||
            parsedPaymentDate.toISOString().slice(0, 10) !==
                normalizedPaymentDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment date",
            });
        }

        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [assignment] = await tx
                .select({
                    id: studentFeeAssignments.id,
                    studentId: studentFeeAssignments.studentId,
                    feeStructureId:
                        studentFeeAssignments.feeStructureId,
                    amount: studentFeeAssignments.amount,
                })
                .from(studentFeeAssignments)
                .where(
                    and(
                        eq(studentFeeAssignments.id, assignmentId),
                        eq(
                            studentFeeAssignments.tenantId,
                            tenantId
                        )
                    )
                )
                .limit(1)
                .for("update");

            if (!assignment) {
                return {
                    error: {
                        status: 404,
                        message: "Fee assignment not found",
                    },
                } as const;
            }

            if (normalizedReference) {
                const [duplicatePayment] = await tx
                    .select({ id: feePayments.id })
                    .from(feePayments)
                    .where(
                        and(
                            eq(feePayments.tenantId, tenantId),
                            eq(
                                feePayments.transactionReference,
                                normalizedReference
                            )
                        )
                    )
                    .limit(1);

                if (duplicatePayment) {
                    return {
                        error: {
                            status: 409,
                            message:
                                "A payment with this transaction reference already exists",
                        },
                    } as const;
                }
            }

            const [paymentTotal] = await tx
                .select({
                    total: sql<string>`coalesce(sum(${feePayments.amount}), 0)`,
                })
                .from(feePayments)
                .where(
                    and(
                        eq(feePayments.tenantId, tenantId),
                        eq(
                            feePayments.studentFeeAssignmentId,
                            assignment.id
                        )
                    )
                );

            const feeAmountInCents = Math.round(
                Number(assignment.amount) * 100
            );
            const paidAmountInCents = Math.round(
                Number(paymentTotal?.total ?? 0) * 100
            );
            const remainingAmountInCents = Math.max(
                feeAmountInCents - paidAmountInCents,
                0
            );

            if (remainingAmountInCents <= 0) {
                return {
                    error: {
                        status: 409,
                        message:
                            "This fee has already been fully paid.",
                    },
                } as const;
            }

            if (amountInCents > remainingAmountInCents) {
                return {
                    error: {
                        status: 400,
                        message: `Payment amount cannot exceed the remaining balance of ₹${(
                            remainingAmountInCents / 100
                        ).toFixed(2)}.`,
                    },
                } as const;
            }

            const newPaidAmountInCents =
                paidAmountInCents + amountInCents;
            const nextStatus =
                newPaidAmountInCents >= feeAmountInCents
                    ? "paid"
                    : "partial";

            const [payment] = await tx
                .insert(feePayments)
                .values({
                    tenantId,
                    studentFeeAssignmentId: assignment.id,
                    studentId: assignment.studentId,
                    feeStructureId: assignment.feeStructureId,
                    amount: (amountInCents / 100).toFixed(2),
                    paymentMethod: normalizedMethod,
                    transactionReference:
                        normalizedReference || null,
                    paymentDate: normalizedPaymentDate,
                    status: "completed",
                    receivedBy: req.user?.userId ?? null,
                })
                .returning();

            await tx
                .update(studentFeeAssignments)
                .set({
                    status: nextStatus,
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(studentFeeAssignments.id, assignment.id),
                        eq(
                            studentFeeAssignments.tenantId,
                            tenantId
                        )
                    )
                );

            return {
                payment,
                assignmentStatus: nextStatus,
                paidAmount: (
                    newPaidAmountInCents / 100
                ).toFixed(2),
                remainingAmount: (
                    Math.max(
                        feeAmountInCents - newPaidAmountInCents,
                        0
                    ) / 100
                ).toFixed(2),
            };
        });

        if ("error" in result && result.error) {
            return res.status(result.error.status).json({
                success: false,
                message: result.error.message,
            });
        }

        return res.status(201).json({
            success: true,
            message: "Fee payment collected successfully",
            data: result,
        });
    } catch (error) {
        console.error("Collect student fee payment error:", error);

        if (isUniqueViolationError(error)) {
            return res.status(409).json({
                success: false,
                message:
                    "A payment with this transaction reference already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to collect fee payment",
        });
    }
}

export async function getStudentFeePayments(
    req: Request,
    res: Response
) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "Tenant access denied",
            });
        }

        const db = getDatabase();

        const result = await db
            .select({
                id: feePayments.id,
                studentFeeAssignmentId:
                    feePayments.studentFeeAssignmentId,
                studentId: feePayments.studentId,
                studentFirstName: students.firstName,
                studentLastName: students.lastName,
                feeStructureId: feePayments.feeStructureId,
                feeName: feeStructures.feeName,
                amount: feePayments.amount,
                paymentMethod: feePayments.paymentMethod,
                transactionReference:
                    feePayments.transactionReference,
                paymentDate: feePayments.paymentDate,
                status: feePayments.status,
                receivedBy: feePayments.receivedBy,
                receivedByName: users.name,
                createdAt: feePayments.createdAt,
            })
            .from(feePayments)
            .innerJoin(
                students,
                eq(feePayments.studentId, students.id)
            )
            .innerJoin(
                feeStructures,
                eq(
                    feePayments.feeStructureId,
                    feeStructures.id
                )
            )
            .leftJoin(
                users,
                and(
                    eq(feePayments.receivedBy, users.id),
                    eq(users.tenantId, tenantId)
                )
            )
            .where(eq(feePayments.tenantId, tenantId))
            .orderBy(
                desc(feePayments.paymentDate),
                desc(feePayments.createdAt)
            );

        return res.status(200).json({
            success: true,
            message: "Fee payments fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get student fee payments error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch fee payments",
        });
    }
}