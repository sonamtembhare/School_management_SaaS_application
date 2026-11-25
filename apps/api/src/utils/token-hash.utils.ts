import { createHash } from "node:crypto";

export function hashToken(token: string): string {
    return createHash("sha256")
        .update(token)
        .digest("hex");
}

export function getRefreshTokenExpiry(): Date {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 7);

    return expiry;
}