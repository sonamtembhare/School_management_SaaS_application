import type { Request, Response, NextFunction } from "express";
import { and, eq } from "drizzle-orm";

import {
    permissions,
    roles,
    rolePermissions,
    userRoles,
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

type PermissionMode = "all" | "any";

async function getAssignedPermissionNames(
    userId: string,
    tenantId: string
): Promise<Set<string>> {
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
                eq(userRoles.userId, userId),
                eq(userRoles.tenantId, tenantId),
                eq(roles.tenantId, tenantId)
            )
        );

    return new Set(
        assignedPermissions.map(
            (permission) => permission.name
        )
    );
}

function authorize(
    mode: PermissionMode,
    permissionNames: string[]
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

            if (permissionNames.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: "No permissions specified",
                });
            }

            const userPermissions = await getAssignedPermissionNames(
                req.user.userId,
                req.user.tenantId
            );

            const hasAccess =
                mode === "all"
                    ? permissionNames.every((permission) =>
                          userPermissions.has(permission)
                      )
                    : permissionNames.some((permission) =>
                          userPermissions.has(permission)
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

export function authorizePermissions(
    ...requiredPermissions: string[]
) {
    return authorize("all", requiredPermissions);
}

export function authorizeAnyPermissions(
    ...allowedPermissions: string[]
) {
    return authorize("any", allowedPermissions);
}
