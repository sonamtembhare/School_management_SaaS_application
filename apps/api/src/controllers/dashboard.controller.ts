import type { Request, Response } from "express";

import { getDashboardData } from "../services/dashboard.service.js";

export async function getDashboard(req: Request, res: Response) {
    try {
        const tenantId = req.user?.tenantId;

        if (!tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const data = await getDashboardData(tenantId);

        res.setHeader("Cache-Control", "private, no-store");

        return res.status(200).json({
            success: true,
            message: "Dashboard fetched successfully",
            data,
        });
    } catch (error) {
        console.error("Get dashboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch dashboard",
        });
    }
}
