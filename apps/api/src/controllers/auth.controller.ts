
import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";

import {
    tenants,
    users,
    roles,
    userRoles,
    refreshTokens,
    permissions,
    rolePermissions,
    defaultPermissions
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";

import {
    registerSchema,
    loginSchema,
    refreshTokenSchema,
    logoutSchema,
} from "../validators/auth.validator.js";

import {
    generateAccessToken,
    generateRefreshToken,
} from "../utils/auth.utils.js";

import {
    hashToken,
    getRefreshTokenExpiry,
} from "../utils/token-hash.utils.js";


export async function register(
    req: Request,
    res: Response
) {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: validation.error.issues,
        });
    }

    const {
        schoolName,
        schoolSlug,
        name,
        email,
        password,
        phone,
    } = validation.data;

    try {
        const db = getDatabase();

        const normalizedEmail = email.toLowerCase().trim();
        const normalizedSlug = schoolSlug.toLowerCase().trim();

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await db.transaction(async (tx) => {
            const [tenant] = await tx
                .insert(tenants)
                .values({
                    schoolName,
                    slug: normalizedSlug,
                    email: normalizedEmail,
                    phone: phone || null,
                })
                .returning({ id: tenants.id });

            const [user] = await tx
                .insert(users)
                .values({
                    tenantId: tenant.id,
                    name,
                    email: normalizedEmail,
                    passwordHash,
                    phone: phone || null,
                })
                .returning({ id: users.id });

            const [role] = await tx
                .insert(roles)
                .values({
                    tenantId: tenant.id,
                    name: "SCHOOL_OWNER",
                    description: "School owner with school management access",
                    isSystemRole: false,
                })
                .returning({ id: roles.id });
            const defaultPermissionRecords = await tx
                .select({
                    id: permissions.id,
                    name: permissions.name,
                })
                .from(permissions);

            const ownerPermissionNames = new Set(
                defaultPermissions.map((permission) => permission.name)
            );

            const ownerPermissions = defaultPermissionRecords.filter(
                (permission) => ownerPermissionNames.has(
                    permission.name as typeof defaultPermissions[number]["name"]
                )
            );

            if (ownerPermissions.length > 0) {
                await tx.insert(rolePermissions).values(
                    ownerPermissions.map((permission) => ({
                        roleId: role.id,
                        permissionId: permission.id,
                    }))
                );
            }


            await tx.insert(userRoles).values({
                tenantId: tenant.id,
                userId: user.id,
                roleId: role.id,
            });

            const payload = {
                userId: user.id,
                tenantId: tenant.id,
                role: "SCHOOL_OWNER",
            };

            const accessToken = generateAccessToken(payload);
            const refreshToken = generateRefreshToken(payload);

            await tx.insert(refreshTokens).values({
                userId: user.id,
                tokenHash: hashToken(refreshToken),
                expiresAt: getRefreshTokenExpiry(),
            });

            return {
                userId: user.id,
                tenantId: tenant.id,
                accessToken,
                refreshToken,
            };
        });

        return res.status(201).json({
            success: true,
            message: "School registered successfully",
            data: result,
        });
    } catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Registration failed",
        });
    }
}


export async function login(
    req: Request,
    res: Response
) {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: validation.error.issues,
        });
    }

    const { email, password } = validation.data;

    try {
        const db = getDatabase();

        const normalizedEmail = email.toLowerCase().trim();

        const [user] = await db
            .select({
                id: users.id,
                email: users.email,
                name: users.name,
                passwordHash: users.passwordHash,
                tenantId: users.tenantId,
                isActive: users.isActive
            })
            .from(users)
            .where(eq(users.email, normalizedEmail))
            .limit(1);

        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Please contact your administrator.",
            });
        }

        // Check if associated tenant is active
        const [tenant] = await db
            .select({ isActive: tenants.isActive })
            .from(tenants)
            .where(eq(tenants.id, user.tenantId as string))
            .limit(1);

        if (!tenant || !tenant.isActive) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        // Get user's role
        const [userRole] = await db
            .select({ name: roles.name })
            .from(userRoles)
            .innerJoin(roles, eq(userRoles.roleId, roles.id))
            .where(eq(userRoles.userId, user.id));

        const payload = {
            userId: user.id,
            tenantId: user.tenantId,
            role: userRole?.name || "SCHOOL_OWNER",
        };

        const accessToken = generateAccessToken(payload);
        const refreshToken = generateRefreshToken(payload);

        await db.insert(refreshTokens).values({
            userId: user.id,
            tokenHash: hashToken(refreshToken),
            expiresAt: getRefreshTokenExpiry(),
        });

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                userId: user.id,
                tenantId: user.tenantId,
                name: user.name,
                email: user.email,
                role: userRole?.name || "SCHOOL_OWNER",
                accessToken,
                refreshToken,
            },
        });
    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}


export async function refresh(
    req: Request,
    res: Response
) {
    const validation = refreshTokenSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            success: false,
            message: "Invalid refresh token",
        });
    }

    try {
        const { refreshToken } = validation.data;

        const secret = process.env.JWT_REFRESH_TOKEN_SECRET;

        if (!secret) {
            throw new Error("Refresh token secret is missing");
        }

        const decoded = jwt.verify(refreshToken, secret);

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
                message: "Invalid refresh token payload",
            });
        }

        const db = getDatabase();
        const [user] = await db
            .select({
                id: users.id,
                tenantId: users.tenantId,
                isActive: users.isActive,
            })
            .from(users)
            .where(eq(users.id, decoded.userId))
            .limit(1);

        if (
            !user ||
            !user.isActive ||
            user.tenantId !== decoded.tenantId
        ) {
            return res.status(401).json({
                success: false,
                message: "User account is inactive or invalid",
            });
        }
        const result = await db.transaction(async (tx) => {
            const [storedToken] = await tx
                .select()
                .from(refreshTokens)
                .where(
                    eq(
                        refreshTokens.tokenHash,
                        hashToken(refreshToken)
                    )
                )
                .limit(1);

            if (
                !storedToken ||
                storedToken.revokedAt ||
                storedToken.expiresAt <= new Date() ||
                storedToken.userId !== decoded.userId
            ) {
                return null;
            }

            const [revokedToken] = await tx
                .update(refreshTokens)
                .set({
                    revokedAt: new Date(),
                })
                .where(
                    eq(refreshTokens.id, storedToken.id)
                )
                .returning({
                    id: refreshTokens.id,
                });

            if (!revokedToken) {
                return null;
            }

            const payload = {
                userId: decoded.userId,
                tenantId: decoded.tenantId,
                role: decoded.role,
            };

            const newAccessToken = generateAccessToken(payload);
            const newRefreshToken = generateRefreshToken(payload);

            await tx.insert(refreshTokens).values({
                userId: decoded.userId,
                tokenHash: hashToken(newRefreshToken),
                expiresAt: getRefreshTokenExpiry(),
            });

            return {
                accessToken: newAccessToken,
                refreshToken: newRefreshToken,
            };
        });

        if (!result) {
            return res.status(401).json({
                success: false,
                message: "Refresh token is invalid or expired",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Tokens refreshed successfully",
            data: result,
        });
    } catch (error) {
        console.error("Refresh token error:", error);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired refresh token",
        });
    }
}

export async function logout(
    req: Request,
    res: Response
) {
    const validation = logoutSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            success: false,
            message: "Refresh token is required",
        });
    }

    try {
        const { refreshToken } = validation.data;

        const db = getDatabase();

        const [storedToken] = await db
            .select()
            .from(refreshTokens)
            .where(eq(refreshTokens.tokenHash, hashToken(refreshToken)))
            .limit(1);

        if (
            !storedToken ||
            storedToken.revokedAt ||
            storedToken.userId !== req.user?.userId
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid refresh token",
            });
        }

        await db
            .update(refreshTokens)
            .set({
                revokedAt: new Date(),
            })
            .where(eq(refreshTokens.id, storedToken.id));

        return res.status(200).json({
            success: true,
            message: "Logout successful",
        });
    } catch (error) {
        console.error("Logout error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}
export async function getMe(
    req: Request,
    res: Response
) {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const db = getDatabase();

        const [user] = await db
            .select({
                id: users.id,
                name: users.name,
                email: users.email,
                phone: users.phone,
                tenantId: users.tenantId,
            })
            .from(users)
            .where(eq(users.id, req.user.userId))
            .limit(1);

        if (!user || user.tenantId !== req.user.tenantId) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const [userRole] = await db
            .select({ name: roles.name })
            .from(userRoles)
            .innerJoin(roles, eq(userRoles.roleId, roles.id))
            .where(eq(userRoles.userId, user.id))
            .limit(1);

        return res.status(200).json({
            success: true,
            data: {
                ...user,
                role: userRole?.name ?? null,
            },
        });
    } catch (error) {
        console.error("Get profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}