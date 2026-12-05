import type { Request, Response } from "express";
import { and, eq } from "drizzle-orm";

import {
    studentFeeAssignments,
    students,
    feeStructures,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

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

        const result = await db
            .select({
                id: studentFeeAssignments.id,
                studentId: studentFeeAssignments.studentId,
                feeStructureId: studentFeeAssignments.feeStructureId,
                feeName: feeStructures.feeName,
                amount: studentFeeAssignments.amount,
                dueDate: studentFeeAssignments.dueDate,
                status: studentFeeAssignments.status,
                assignedAt: studentFeeAssignments.assignedAt,
            })
            .from(studentFeeAssignments)
            .leftJoin(
                students,
                eq(studentFeeAssignments.studentId, students.id)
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

        return res.status(500).json({
            success: false,
            message: "Failed to assign fee to student",
        });
    }
}