import type { Request, Response } from "express";
import { eq } from "drizzle-orm";

import { classes } from "@school-saas/database";
import { getDatabase } from "../config/db.js";

export async function getClasses(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();

        const result = await db
            .select()
            .from(classes)
            .where(eq(classes.tenantId, req.user.tenantId));

        return res.status(200).json({
            success: true,
            message: "Classes fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get classes error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch classes",
        });
    }
}

export async function createClass(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const { name, numericValue } = req.body;

        if (!name?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Class name is required",
            });
        }

        const db = getDatabase();

        const [newClass] = await db
            .insert(classes)
            .values({
                tenantId: req.user.tenantId,
                name: name.trim(),
                numericValue: numericValue ?? null,
            })
            .returning();

        return res.status(201).json({
            success: true,
            message: "Class created successfully",
            data: newClass,
        });
    } catch (error) {
        console.error("Create class error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create class",
        });
    }
}