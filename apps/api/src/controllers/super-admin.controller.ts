import type { Request, Response } from "express";
import { eq, and, sql, count, inArray } from "drizzle-orm";
import bcrypt from "bcryptjs";
import {
    generateAccessToken,
    generateRefreshToken,
} from "../utils/auth.utils.js";

import {
    hashToken,
    getRefreshTokenExpiry,
} from "../utils/token-hash.utils.js";
import {
    tenants,
    users,
    roles,
    userRoles,
    permissions,
    rolePermissions,
    defaultPermissions,
    refreshTokens
} from "@school-saas/database";

import { getDatabase } from "../config/db.js";


export async function login(req: Request, res: Response) {
    const { email, password } = req.body;

    try {
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        const db = getDatabase();

        const normalizedEmail = email.toLowerCase().trim();

        const [user] = await db
            .select({
                id: users.id,
                email: users.email,
                name: users.name,
                tenantId: users.tenantId,
                passwordHash: users.passwordHash,
                isActive: users.isActive,
            })
            .from(users)
            .where(eq(users.email, normalizedEmail))
            .limit(1);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid super admin credentials",
            });
        }

        if (!user.isActive || user.tenantId !== null) {
            return res.status(403).json({
                success: false,
                message: "Super admin account is inactive or invalid",
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid super admin credentials",
            });
        }

        const [role] = await db
            .select({
                name: roles.name,
            })
            .from(userRoles)
            .innerJoin(
                roles,
                eq(userRoles.roleId, roles.id)
            )
            .where(
                and(
                    eq(userRoles.userId, user.id),
                    eq(roles.name, "SUPER_ADMIN")
                )
            );

        if (!role) {
            return res.status(403).json({
                success: false,
                message: "Super admin access required",
            });
        }

        const payload = {
            userId: user.id,
            tenantId: null,
            role: "SUPER_ADMIN",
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
            message: "Super admin login successful",
            data: {
                userId: user.id,
                tenantId: null,
                name: user.name,
                email: user.email,
                accessToken,
                refreshToken,
            },
        });
    } catch (error) {
        console.error("Super admin login error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}


export async function getMe(req: Request, res: Response) {
    try {
        if (!req.user?.userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        // Role check is handled by authSuperAdminMiddleware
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

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: user,
        });
    } catch (error) {
        console.error("Get super admin profile error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}

export async function getPlatformOverview(req: Request, res: Response) {
    try {
        const db = getDatabase();

        const [totalSchools] = await db
            .select({ count: count(tenants.id) })
            .from(tenants);

        const [activeSchools] = await db
            .select({ count: count(tenants.id) })
            .from(tenants)
            .where(eq(tenants.isActive, true));

        const [suspendedSchools] = await db
            .select({ count: count(tenants.id) })
            .from(tenants)
            .where(eq(tenants.isActive, false));

        const [totalUsers] = await db
            .select({ count: count(users.id) })
            .from(users);

        return res.status(200).json({
            success: true,
            data: {
                totalSchools: totalSchools.count,
                activeSchools: activeSchools.count,
                suspendedSchools: suspendedSchools.count,
                totalUsers: totalUsers.count,
            },
        });
    } catch (error) {
        console.error("Get platform overview error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}

export async function listSchools(req: Request, res: Response) {
    try {
        const db = getDatabase();

        const schools = await db.select().from(tenants);

        return res.status(200).json({
            success: true,
            data: schools,
        });
    } catch (error) {
        console.error("List schools error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}

export async function getSchoolById(req: Request, res: Response) {
    try {
        const db = getDatabase();
        const { id } = req.params;

        const [school] = await db
            .select()
            .from(tenants)
            .where(eq(tenants.id, id as any))
            .limit(1);

        if (!school) {
            return res.status(404).json({
                success: false,
                message: "School not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: school,
        });
    } catch (error) {
        console.error("Get school details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch school details",
        });
    }
}

export async function createSchool(req: Request, res: Response) {
    const { schoolName, schoolSlug, email, phone, address, city, state, pincode, adminPassword } = req.body;

    try {
        const db = getDatabase();

        const normalizedEmail = email.toLowerCase().trim();
        const normalizedSlug = schoolSlug.toLowerCase().trim();

        // Check for duplicate slug
        const [existingSlug] = await db
            .select({ id: tenants.id })
            .from(tenants)
            .where(eq(tenants.slug, normalizedSlug));

        if (existingSlug) {
            return res.status(409).json({
                success: false,
                message: "School slug already exists. Please choose a different slug.",
            });
        }
        // Validate admin password
        if (!adminPassword || adminPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Admin password must be at least 8 characters",
            });
        }

        const passwordHash = await bcrypt.hash(adminPassword, 12);
        // Check for duplicate email
        const [existingEmail] = await db
            .select({ id: tenants.id })
            .from(tenants)
            .where(eq(tenants.email, normalizedEmail))
            .limit(1);

        const [existingUserEmail] = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, normalizedEmail))
            .limit(1);

        if (existingEmail || existingUserEmail) {
            return res.status(409).json({
                success: false,
                message: "Email already exists. Please use a different email.",
            });
        }

        // Create tenant
        const [tenant] = await db
            .insert(tenants)
            .values({
                schoolName,
                slug: normalizedSlug,
                email: normalizedEmail,
                phone: phone || null,
                address,
                city,
                state,
                pincode,
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date(),
            })
            .returning();



        const [user] = await db
            .insert(users)
            .values({
                tenantId: tenant.id,
                name: schoolName,
                email: normalizedEmail,
                passwordHash,
                phone: phone || null,
            })
            .returning({
                id: users.id,
                email: users.email,
                name: users.name,
            });

        // Assign SCHOOL_OWNER role to the user
        const [role] = await db
            .insert(roles)
            .values({
                tenantId: tenant.id,
                name: "SCHOOL_OWNER",
                description: "School owner with school management access",
                isSystemRole: false,
            })
            .returning({ id: roles.id });

        await db.insert(userRoles).values({
            tenantId: tenant.id,
            userId: user.id,
            roleId: role.id,
        });

        // Grant default permissions to the SCHOOL_OWNER role
        const defaultPermissionRecords = await db
            .select({ id: permissions.id, name: permissions.name })
            .from(permissions);

        const ownerPermissionNamesSet = new Set<string>(
            defaultPermissions.map((permission) => permission.name)
        );

        const ownerPermissions: any[] = [];
        for (const permission of defaultPermissionRecords) {
            if (ownerPermissionNamesSet.has(permission.name as string)) {
                ownerPermissions.push(permission);
            }
        }

        if (ownerPermissions.length > 0) {
            await db.insert(rolePermissions).values(
                ownerPermissions.map((permission) => ({
                    roleId: role.id,
                    permissionId: permission.id,
                }))
            );
        }

        const { generateAccessToken, generateRefreshToken } = await import("../utils/auth.utils.js");
        const { hashToken, getRefreshTokenExpiry } = await import("../utils/token-hash.utils.js");

        const payload = {
            userId: user.id,
            tenantId: tenant.id,
            role: "SCHOOL_OWNER",
        };

        const accessToken = generateAccessToken(payload);
        const refreshToken = generateRefreshToken(payload);

        await db.insert(refreshTokens).values({
            userId: user.id,
            tokenHash: hashToken(refreshToken),
            expiresAt: getRefreshTokenExpiry(),
        });

        return res.status(201).json({
            success: true,
            message: "School created successfully with initial School Admin account",
            data: {
                tenant: {
                    id: tenant.id,
                    schoolName: tenant.schoolName,
                    slug: tenant.slug,
                    email: tenant.email,
                    isActive: tenant.isActive,
                },
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                },
                accessToken,
                refreshToken,
            },
        });
    } catch (error) {
        console.error("Create school error:", error);
        return res.status(500).json({
            success: false,
            message: "School creation failed",
        });
    }
}

export async function updateSchool(req: Request, res: Response) {
    const { id } = req.params;
    const { isActive, ...data } = req.body;

    try {
        const db = getDatabase();

        // Check if toggling active status
        const [previous] = await db
            .select()
            .from(tenants)
            .where(eq(tenants.id, id as any))
            .limit(1);

        const updateData: any = {
            updatedAt: new Date(),
        };

        if (isActive !== undefined) {
            updateData.isActive = isActive;
        }

        if (data.schoolName) updateData.schoolName = data.schoolName;
        if (data.slug) updateData.slug = data.slug.toLowerCase().trim();
        if (data.email) updateData.email = data.email.toLowerCase().trim();
        if (data.phone !== undefined) updateData.phone = data.phone || null;
        if (data.address) updateData.address = data.address;
        if (data.city) updateData.city = data.city;
        if (data.state) updateData.state = data.state;
        if (data.pincode) updateData.pincode = data.pincode;

        const [updated] = await db
            .update(tenants)
            .set(updateData)
            .where(eq(tenants.id, id as any))
            .returning();

        if (!updated) {
            return res.status(404).json({
                success: false,
                message: "School not found",
            });
        }

        // If school is being suspended, revoke all active refresh tokens
        if (previous?.isActive === true && updated?.isActive === false) {
            const schoolUsers = await db
                .select({ id: users.id })
                .from(users)
                .where(eq(users.tenantId, updated.id));

            const userIds = schoolUsers.map((user) => user.id);

            if (userIds.length > 0) {
                await db
                    .update(refreshTokens)
                    .set({ revokedAt: new Date() })
                    .where(inArray(refreshTokens.userId, userIds));
            }
        }

        return res.status(200).json({
            success: true,
            message: "School updated successfully",
            data: updated,
        });
    } catch (error) {
        console.error("Update school error:", error);
        return res.status(500).json({
            success: false,
            message: "School update failed",
        });
    }
}