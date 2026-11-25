
import type { Request, Response, NextFunction } from "express";
import { and, eq } from "drizzle-orm";

import {
    permissions,
    roles,
    rolePermissions,
    userRoles,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

export function authorizePermissions(
    ...requiredPermissions: string[]
) {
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

            if (!req.user.tenantId) {
                return res.status(403).json({
                    success: false,
                    message: "School tenant is required",
                });
            }

            if (requiredPermissions.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: "No permissions specified",
                });
            }

            const db = getDatabase();

            const assignedPermissions = await db
                .select({
                    name: permissions.name,
                })
                .from(userRoles)
                .innerJoin(
                    roles,
                    eq(userRoles.roleId, roles.id)
                )
                .innerJoin(
                    rolePermissions,
                    eq(rolePermissions.roleId, roles.id)
                )
                .innerJoin(
                    permissions,
                    eq(rolePermissions.permissionId, permissions.id)
                )
                .where(
                    and(
                        eq(userRoles.userId, req.user.userId),
                        eq(userRoles.tenantId, req.user.tenantId),
                        eq(roles.tenantId, req.user.tenantId)
                    )
                );

            const userPermissions = new Set(
                assignedPermissions.map(
                    (permission) => permission.name
                )
            );

            const hasAccess = requiredPermissions.every(
                (permission) => userPermissions.has(permission)
            );

            if (!hasAccess) {
                return res.status(403).json({
                    success: false,
                    message: "You do not have permission to access this resource",
                });
            }

            next();
        } catch (error) {
            console.error("Permission authorization error:", error);

            return res.status(500).json({
                success: false,
                message: "Permission authorization failed",
            });
        }
    };
}
