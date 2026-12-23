import type { Request, Response } from "express";

import { getDatabase } from "../config/db.js";
import { ensureDefaultFinanceSetup } from "../services/finance/coa-defaults.js";
import {
    getFinanceContext,
    sendFinanceError,
} from "../services/finance/common.service.js";

export async function setupFinance(req: Request, res: Response) {
    try {
        const context = getFinanceContext(req);
        const db = getDatabase();

        const result = await db.transaction(async (tx) => {
            return ensureDefaultFinanceSetup(
                tx,
                context.tenantId,
                context.userId
            );
        });

        return res.status(200).json({
            success: true,
            message: "Finance setup completed",
            data: result,
        });
    } catch (error) {
        return sendFinanceError(
            res,
            error,
            "Failed to initialize Finance setup"
        );
    }
}
