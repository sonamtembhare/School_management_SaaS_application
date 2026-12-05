
import type { Request, Response } from "express";
import { and, eq } from "drizzle-orm";

import {
    feeStructures,
    classes,
    academicSessions,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

export async function getFeeStructures(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();

        const result = await db
            .select({
                id: feeStructures.id,
                feeName: feeStructures.feeName,
                description: feeStructures.description,
                amount: feeStructures.amount,
                dueDate: feeStructures.dueDate,
                academicSessionId: feeStructures.academicSessionId,
                classId: feeStructures.classId,
                className: classes.name,
                createdAt: feeStructures.createdAt,
            })
            .from(feeStructures)
            .leftJoin(
                classes,
                eq(feeStructures.classId, classes.id)
            )
            .where(eq(feeStructures.tenantId, req.user.tenantId));

        return res.status(200).json({
            success: true,
            message: "Fee structures fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get fee structures error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch fee structures",
        });
    }
}

export async function createFeeStructure(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const {
            academicSessionId,
            classId,
            feeName,
            description,
            amount,
            dueDate,
        } = req.body;

        if (
            !academicSessionId ||
            !classId ||
            !feeName?.trim() ||
            amount === undefined ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid fee details",
            });
        }

        const db = getDatabase();

        const [session] = await db
            .select({ id: academicSessions.id })
            .from(academicSessions)
            .where(
                and(
                    eq(academicSessions.id, academicSessionId),
                    eq(academicSessions.tenantId, req.user.tenantId)
                )
            )
            .limit(1);

        if (!session) {
            return res.status(404).json({
                success: false,
                message: "Academic session not found",
            });
        }

        const [schoolClass] = await db
            .select({ id: classes.id })
            .from(classes)
            .where(
                and(
                    eq(classes.id, classId),
                    eq(classes.tenantId, req.user.tenantId)
                )
            )
            .limit(1);

        if (!schoolClass) {
            return res.status(404).json({
                success: false,
                message: "Class not found",
            });
        }

        const [result] = await db
            .insert(feeStructures)
            .values({
                tenantId: req.user.tenantId,
                academicSessionId,
                classId,
                feeName: feeName.trim(),
                description: description?.trim() || null,
                amount: String(amount),
                dueDate: dueDate || null,
            })
            .returning();

        return res.status(201).json({
            success: true,
            message: "Fee structure created successfully",
            data: result,
        });
    } catch (error) {
        console.error("Create fee structure error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create fee structure",
        });
    }
}

