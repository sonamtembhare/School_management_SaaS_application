import jwt from "jsonwebtoken";
export type TokenPayload = {
    userId: string;
    tenantId: string | null;
    role: string;
};

function getAccessSecret(): string {
    const secret = process.env.JWT_ACCESS_TOKEN_SECRET;

    if (!secret) {
        throw new Error("JWT_ACCESS_TOKEN_SECRET is missing");
    }

    return secret;
}

function getRefreshSecret(): string {
    const secret = process.env.JWT_REFRESH_TOKEN_SECRET;

    if (!secret) {
        throw new Error("JWT_REFRESH_TOKEN_SECRET is missing");
    }

    return secret;
}

export function generateAccessToken(payload: TokenPayload): string {
    return jwt.sign(payload, getAccessSecret(), {
        expiresIn: "15m",
    });
}

export function generateRefreshToken(payload: TokenPayload): string {
    return jwt.sign(payload, getRefreshSecret(), {
        expiresIn: "7d",
    });
}