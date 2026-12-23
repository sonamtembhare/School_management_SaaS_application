import { Router } from "express";
import {
    login,
    getMe,
    getPlatformOverview,
    listSchools,
    getSchoolById,
    createSchool,
    updateSchool,
    getSchoolAccounts,
    createSchoolAccount,
    resetSchoolAccountPassword,
} from "../controllers/super-admin.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { authSuperAdminMiddleware } from "../middleware/super-admin.middleware.js";
import { eq } from "drizzle-orm";

const router = Router();

// Super Admin authentication routes
router.post("/login", login);
router.post("/logout", authMiddleware, authSuperAdminMiddleware, async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({
                success: false,
                message: "Refresh token is required",
            });
        }

        const db = (await import("../config/db.js")).getDatabase();

        const { refreshTokens } = await import("@school-saas/database");
        const { hashToken } = await import("../utils/token-hash.utils.js");

        const [storedToken] = await db
            .select()
            .from(refreshTokens)
            .where(eq(refreshTokens.tokenHash, hashToken(refreshToken)))
            .limit(1);

        if (
            !storedToken ||
            storedToken.revokedAt ||
            storedToken.userId !== req.user?.userId ||
            req.user?.tenantId !== null
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid refresh token",
            });
        }

        await db
            .update(refreshTokens)
            .set({ revokedAt: new Date() })
            .where(eq(refreshTokens.id, storedToken.id));

        return res.status(200).json({
            success: true,
            message: "Super admin logout successful",
        });
    } catch (error) {
        console.error("Super admin logout error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
});

// Super Admin protected routes (require SUPER_ADMIN role)
router.get("/me", authMiddleware, authSuperAdminMiddleware, getMe);
router.get("/overview", authMiddleware, authSuperAdminMiddleware, getPlatformOverview);
router.get("/schools", authMiddleware, authSuperAdminMiddleware, listSchools);
router.post("/schools", authMiddleware, authSuperAdminMiddleware, createSchool);
router.put("/schools/:id", authMiddleware, authSuperAdminMiddleware, updateSchool);
router.get("/schools/:id", authMiddleware, authSuperAdminMiddleware, getSchoolById);
router.get("/schools/:id/accounts", authMiddleware, authSuperAdminMiddleware, getSchoolAccounts);
router.post("/schools/:id/accounts", authMiddleware, authSuperAdminMiddleware, createSchoolAccount);
router.post("/schools/:id/accounts/:userId/reset-password", authMiddleware, authSuperAdminMiddleware, resetSchoolAccountPassword);
export default router;