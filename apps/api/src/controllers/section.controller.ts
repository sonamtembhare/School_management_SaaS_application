import type { Request, Response } from "express";
import { and, eq } from "drizzle-orm";

import {
    sections,
    classes,
    academicSessions,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

export async function getSections(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();
        const classId = req.query.classId as string | undefined;

        const conditions = [eq(sections.tenantId, req.user.tenantId)];

        if (classId) {
            conditions.push(eq(sections.classId, classId));
        }

        const result = await db
            .select()
            .from(sections)
            .where(and(...conditions));

        return res.status(200).json({
            success: true,
            message: "Sections fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get sections error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch sections",
        });
    }
}

export async function createSection(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const { classId, academicSessionId, name, capacity } = req.body;

        if (!classId || !academicSessionId || !name?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Class, academic session and section name are required",
            });
        }

        const db = getDatabase();

        const [classRecord] = await db
            .select()
            .from(classes)
            .where(
                and(
                    eq(classes.id, classId),
                    eq(classes.tenantId, req.user.tenantId)
                )
            )
            .limit(1);

        if (!classRecord) {
            return res.status(404).json({
                success: false,
                message: "Class not found",
            });
        }

        const [sessionRecord] = await db
            .select()
            .from(academicSessions)
            .where(
                and(
                    eq(academicSessions.id, academicSessionId),
                    eq(academicSessions.tenantId, req.user.tenantId)
                )
            )
            .limit(1);

        if (!sessionRecord) {
            return res.status(404).json({
                success: false,
                message: "Academic session not found",
            });
        }

        const [newSection] = await db
            .insert(sections)
            .values({
                tenantId: req.user.tenantId,
                classId,
                academicSessionId,
                name: name.trim(),
                capacity: capacity ?? null,
            })
            .returning();

        return res.status(201).json({
            success: true,
            message: "Section created successfully",
            data: newSection,
        });
    } catch (error) {
        console.error("Create section error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create section",
        });
    }
}