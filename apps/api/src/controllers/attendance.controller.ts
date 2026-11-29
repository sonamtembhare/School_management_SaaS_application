
import type { Request, Response } from "express";
import { and, eq } from "drizzle-orm";

import {
    studentAttendance,
    studentEnrollments,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

export async function createAttendance(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const {
            enrollmentId,
            attendanceDate,
            status,
            remarks,
        } = req.body;

        const db = getDatabase();

        const [enrollment] = await db
            .select({ id: studentEnrollments.id })
            .from(studentEnrollments)
            .where(
                and(
                    eq(studentEnrollments.id, enrollmentId),
                    eq(studentEnrollments.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!enrollment) {
            return res.status(404).json({
                success: false,
                message: "Student enrollment not found",
            });
        }

        const [attendance] = await db
            .insert(studentAttendance)
            .values({
                tenantId,
                enrollmentId,
                attendanceDate,
                status,
                remarks: remarks || null,
                markedBy: req.user?.userId,
            })
            .returning();

        return res.status(201).json({
            success: true,
            message: "Attendance marked successfully",
            data: attendance,
        });
    } catch (error) {
        console.error("Create attendance error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to mark attendance. Check for duplicate attendance.",
        });
    }
}

export async function getAttendanceByDate(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;
        const attendanceDate = req.query.date;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        if (typeof attendanceDate !== "string" || !attendanceDate) {
            return res.status(400).json({
                success: false,
                message: "Attendance date is required",
            });
        }

        const db = getDatabase();

        const result = await db
            .select()
            .from(studentAttendance)
            .where(
                and(
                    eq(studentAttendance.tenantId, tenantId),
                    eq(studentAttendance.attendanceDate, attendanceDate)
                )
            );

        return res.status(200).json({
            success: true,
            message: "Attendance fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get attendance error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch attendance",
        });
    }
}

export async function getStudentAttendance(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;
        const studentId = req.params.studentId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        if (typeof studentId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid student ID is required",
            });
        }

        const db = getDatabase();

        const result = await db
            .select({
                attendance: studentAttendance,
                enrollment: studentEnrollments,
            })
            .from(studentAttendance)
            .innerJoin(
                studentEnrollments,
                eq(studentAttendance.enrollmentId, studentEnrollments.id)
            )
            .where(
                and(
                    eq(studentAttendance.tenantId, tenantId),
                    eq(studentEnrollments.studentId, studentId),
                    eq(studentEnrollments.tenantId, tenantId)
                )
            );

        return res.status(200).json({
            success: true,
            message: "Student attendance fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get student attendance error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch student attendance",
        });
    }
}

export async function updateAttendance(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;
        const id = req.params.id;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        if (typeof id !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid attendance ID is required",
            });
        }

        const { status, remarks } = req.body;
        const db = getDatabase();

        const [existing] = await db
            .select({ id: studentAttendance.id })
            .from(studentAttendance)
            .where(
                and(
                    eq(studentAttendance.id, id),
                    eq(studentAttendance.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found",
            });
        }

        const [updated] = await db
            .update(studentAttendance)
            .set({
                ...(status !== undefined && { status }),
                ...(remarks !== undefined && { remarks }),
                updatedAt: new Date(),
            })
            .where(
                and(
                    eq(studentAttendance.id, id),
                    eq(studentAttendance.tenantId, tenantId)
                )
            )
            .returning();

        return res.status(200).json({
            success: true,
            message: "Attendance updated successfully",
            data: updated,
        });
    } catch (error) {
        console.error("Update attendance error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update attendance",
        });
    }
}
