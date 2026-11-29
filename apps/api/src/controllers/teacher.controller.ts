
import type { Request, Response } from "express";
import { and, eq } from "drizzle-orm";

import {
    employees,
    teacherProfiles,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

export async function createTeacher(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const {
            employeeNumber,
            firstName,
            lastName,
            email,
            phone,
            designation,
            joiningDate,
            qualification,
            specialization,
            experienceYears,
            bio,
        } = req.body;

        if (
            !employeeNumber ||
            !firstName ||
            !phone ||
            !designation ||
            !joiningDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Required teacher details are missing",
            });
        }

        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            const [employee] = await tx
                .insert(employees)
                .values({
                    tenantId,
                    employeeNumber,
                    firstName,
                    lastName: lastName || null,
                    email: email || null,
                    phone,
                    designation,
                    joiningDate,
                })
                .returning();

            const [profile] = await tx
                .insert(teacherProfiles)
                .values({
                    employeeId: employee.id,
                    qualification: qualification || null,
                    specialization: specialization || null,
                    experienceYears: experienceYears ?? 0,
                    bio: bio || null,
                })
                .returning();

            return { ...employee, profile };
        });

        return res.status(201).json({
            success: true,
            message: "Teacher created successfully",
            data: result,
        });
    } catch (error) {
        console.error("Create teacher error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create teacher",
        });
    }
}

export async function getTeachers(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();

        const result = await db
            .select()
            .from(employees)
            .leftJoin(
                teacherProfiles,
                eq(teacherProfiles.employeeId, employees.id)
            )
            .where(eq(employees.tenantId, tenantId));

        return res.status(200).json({
            success: true,
            message: "Teachers fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get teachers error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch teachers",
        });
    }
}

export async function getTeacherById(req: Request, res: Response) {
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
                message: "Valid teacher ID is required",
            });
        }

        const db = getDatabase();

        const [result] = await db
            .select()
            .from(employees)
            .leftJoin(
                teacherProfiles,
                eq(teacherProfiles.employeeId, employees.id)
            )
            .where(
                and(
                    eq(employees.id, id),
                    eq(employees.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Teacher fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get teacher error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch teacher",
        });
    }
}

export async function updateTeacher(req: Request, res: Response) {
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
                message: "Valid teacher ID is required",
            });
        }

        const db = getDatabase();

        const {
            employeeNumber,
            firstName,
            lastName,
            email,
            phone,
            designation,
            joiningDate,
            isActive,
            qualification,
            specialization,
            experienceYears,
            bio,
        } = req.body;

        const [existing] = await db
            .select({ id: employees.id })
            .from(employees)
            .where(
                and(
                    eq(employees.id, id),
                    eq(employees.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found",
            });
        }

        const result = await db.transaction(async (tx) => {
            const [employee] = await tx
                .update(employees)
                .set({
                    ...(employeeNumber !== undefined && { employeeNumber }),
                    ...(firstName !== undefined && { firstName }),
                    ...(lastName !== undefined && { lastName }),
                    ...(email !== undefined && { email }),
                    ...(phone !== undefined && { phone }),
                    ...(designation !== undefined && { designation }),
                    ...(joiningDate !== undefined && { joiningDate }),
                    ...(isActive !== undefined && { isActive }),
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(employees.id, id),
                        eq(employees.tenantId, tenantId)
                    )
                )
                .returning();

            const [existingProfile] = await tx
                .select({ id: teacherProfiles.id })
                .from(teacherProfiles)
                .where(eq(teacherProfiles.employeeId, id))
                .limit(1);

            const profileData = {
                ...(qualification !== undefined && { qualification }),
                ...(specialization !== undefined && { specialization }),
                ...(experienceYears !== undefined && { experienceYears }),
                ...(bio !== undefined && { bio }),
                updatedAt: new Date(),
            };

            if (existingProfile) {
                await tx
                    .update(teacherProfiles)
                    .set(profileData)
                    .where(eq(teacherProfiles.employeeId, id));
            } else {
                await tx.insert(teacherProfiles).values({
                    employeeId: id,
                    qualification: qualification || null,
                    specialization: specialization || null,
                    experienceYears: experienceYears ?? 0,
                    bio: bio || null,
                });
            }

            return employee;
        });

        return res.status(200).json({
            success: true,
            message: "Teacher updated successfully",
            data: result,
        });
    } catch (error) {
        console.error("Update teacher error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update teacher",
        });
    }
}

export async function deleteTeacher(req: Request, res: Response) {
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
                message: "Valid teacher ID is required",
            });
        }

        const db = getDatabase();

        const [deleted] = await db
            .delete(employees)
            .where(
                and(
                    eq(employees.id, id),
                    eq(employees.tenantId, tenantId)
                )
            )
            .returning({ id: employees.id });

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Teacher deleted successfully",
            data: deleted,
        });
    } catch (error) {
        console.error("Delete teacher error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete teacher",
        });
    }
}
