import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import { tenants } from "@school-saas/database";
import { eq } from "drizzle-orm";

export async function authMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Access token is required",
        });
    }

    const token = authorization.slice(7);

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Access token is required",
        });
    }

    try {
        const secret = process.env.JWT_ACCESS_TOKEN_SECRET;

        if (!secret) {
            throw new Error("JWT access secret is missing");
        }

        const decoded = jwt.verify(token, secret) as {
            userId: string;
            tenantId: string | null;
            role: string;
        };

        if (
            typeof decoded.userId !== "string" ||
            !(
                typeof decoded.tenantId === "string" ||
                decoded.tenantId === null
            )
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid access token",
            });
        }

        // Check if associated tenant is active (skip for tenantless SUPER_ADMIN)
        let tenantIsActive = true; // default for tenantless SUPER_ADMIN

        if (decoded.tenantId !== null) {
            const { getDatabase } = await import("../config/db.js");
            const db = getDatabase();
            const [tenant] = await db
                .select({ isActive: tenants.isActive })
                .from(tenants)
                .where(eq(tenants.id, decoded.tenantId as string))
                .limit(1);

            if (!tenant || !tenant.isActive) {
                tenantIsActive = false;
            }
        }

        if (!tenantIsActive) {
            return res.status(401).json({
                success: false,
                message: "Account suspended or tenant inactive",
            });
        }

        req.user = {
            userId: decoded.userId,
            tenantId: decoded.tenantId,
            roles: [decoded.role],
        };

        next();
    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired access token",
        });
    }
}