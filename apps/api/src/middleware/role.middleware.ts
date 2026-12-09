
import type { Request, Response, NextFunction } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { roles, userRoles } from "@school-saas/database";
import { getDatabase } from "../config/db.js";

export function authorizeRoles(...allowedRoles: string[]) {
    return async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }

            // Skip tenant check for tenantless SUPER_ADMIN (tenantId === null)
            if (!req.user.tenantId && req.user.tenantId !== null) {
                return res.status(403).json({
                    success: false,
                    message: "School tenant is required",
                });
            }

            const db = getDatabase();
            const tenantCondition =
                req.user.tenantId === null
                    ? and(
                        isNull(userRoles.tenantId),
                        isNull(roles.tenantId)
                    )
                    : and(
                        eq(userRoles.tenantId, req.user.tenantId),
                        eq(roles.tenantId, req.user.tenantId)
                    );

            const assignedRoles = await db
                .select({
                    name: roles.name,
                })
                .from(userRoles)
                .innerJoin(
                    roles,
                    eq(userRoles.roleId, roles.id)
                )
                .where(
                    and(
                        eq(userRoles.userId, req.user.userId),
                        tenantCondition
                    )
                );


            const userRoleNames = assignedRoles.map(
                (role) => role.name
            );

            req.user.roles = userRoleNames;

            const hasAccess = userRoleNames.some((role) =>
                allowedRoles.includes(role)
            );

            if (!hasAccess) {
                return res.status(403).json({
                    success: false,
                    message: "You do not have permission to access this resource",
                });
            }

            next();
        } catch (error) {
            console.error("Role authorization error:", error);

            return res.status(500).json({
                success: false,
                message: "Authorization failed",
            });
        }
    };
}
