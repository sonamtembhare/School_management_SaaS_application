import type { Request, Response, NextFunction } from "express";

export function authSuperAdminMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        // Check if user has SUPER_ADMIN role
        // Works for both tenant-based SCHOOL_OWNER and tenantless global SUPER_ADMIN
        const userRoles: string[] = req.user.roles || [];

        if (!userRoles.includes("SUPER_ADMIN") || req.user.tenantId !== null) {
            return res.status(403).json({
                success: false,
                message: "Super admin access required",
            });
        }

        next();
    } catch (error) {
        console.error("Super admin middleware error:", error);
        return res.status(500).json({
            success: false,
            message: "Authorization failed",
        });
    }
}