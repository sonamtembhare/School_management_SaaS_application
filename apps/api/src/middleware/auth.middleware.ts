
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

type AccessTokenPayload = {
    userId: string;
    tenantId: string | null;
};

export function authMiddleware(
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

        const decoded = jwt.verify(token, secret);

        if (
            typeof decoded === "string" ||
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

        req.user = {
            userId: decoded.userId,
            tenantId: decoded.tenantId,
            roles: [],
        };

        next();
    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired access token",
        });
    }
}
