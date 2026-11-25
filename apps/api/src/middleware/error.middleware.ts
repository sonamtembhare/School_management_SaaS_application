
import type { Request, Response, NextFunction } from "express";

export function errorMiddleware(
    error: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
) {
    console.error("API Error:", error);

    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
}
