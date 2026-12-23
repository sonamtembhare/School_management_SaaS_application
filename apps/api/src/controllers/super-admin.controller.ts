import type { Request, Response } from "express";
import { eq, and, sql, count, inArray, isNull } from "drizzle-orm";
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

// --------------------------------------------------
// Per-school account provisioning (shared by the
// Super Admin API and the CLI accountant provisioner)
// --------------------------------------------------

export const SCHOOL_ACCOUNT_ROLES = [
    "SCHOOL_OWNER",
    "ACCOUNTANT",
] as const;

export type SchoolAccountRole =
    (typeof SCHOOL_ACCOUNT_ROLES)[number];

const ACCOUNTANT_PERMISSIONS = [
    "fee:read",
    "fee:collect",
    "finance:read",
    "finance:create",
].map((name) => ({
    name,
    resource: name.split(":")[0],
    action: name.split(":")[1],
}));

const ROLE_DESCRIPTIONS: Record<SchoolAccountRole, string> = {
    SCHOOL_OWNER: "School owner with school management access",
    ACCOUNTANT:
        "Accountant with fee collection and payment reporting access",
};

export class SchoolAccountError extends Error {
    constructor(
        public readonly status: number,
        message: string
    ) {
        super(message);
        this.name = "SchoolAccountError";
    }
}

export function isSchoolAccountRole(
    value: unknown
): value is SchoolAccountRole {
    return (
        typeof value === "string" &&
        (SCHOOL_ACCOUNT_ROLES as readonly string[]).includes(value)
    );
}

export type ProvisionSchoolAccountInput = {
    tenantId: string;
    email: string;
    password: string;
    role: SchoolAccountRole;
    name?: string;
    allowExistingUser?: boolean;
    updateExistingPassword?: boolean;
};

async function prepareRoleAndPermissions(
    db: ReturnType<typeof getDatabase>,
    tenantId: string,
    role: SchoolAccountRole
): Promise<string> {
    const requiredPermissions =
        role === "ACCOUNTANT"
            ? ACCOUNTANT_PERMISSIONS
            : [...defaultPermissions];

    await db
        .insert(permissions)
        .values(requiredPermissions)
        .onConflictDoNothing({ target: permissions.name });

    const permissionRecords = await db
        .select({ id: permissions.id })
        .from(permissions)
        .where(
            inArray(
                permissions.name,
                requiredPermissions.map((p) => p.name)
            )
        );

    if (permissionRecords.length !== requiredPermissions.length) {
        throw new SchoolAccountError(
            500,
            "Required permissions could not be prepared"
        );
    }

    await db
        .insert(roles)
        .values({
            tenantId,
            name: role,
            description: ROLE_DESCRIPTIONS[role],
            isSystemRole: false,
        })
        .onConflictDoNothing({
            target: [roles.tenantId, roles.name],
        });

    const [roleRecord] = await db
        .select({ id: roles.id })
        .from(roles)
        .where(and(eq(roles.tenantId, tenantId), eq(roles.name, role)))
        .limit(1);

    if (!roleRecord) {
        throw new SchoolAccountError(
            500,
            "Role could not be prepared"
        );
    }

    await db
        .insert(rolePermissions)
        .values(
            permissionRecords.map((permission) => ({
                roleId: roleRecord.id,
                permissionId: permission.id,
            }))
        )
        .onConflictDoNothing({
            target: [
                rolePermissions.roleId,
                rolePermissions.permissionId,
            ],
        });

    return roleRecord.id;
}

export async function provisionSchoolAccount(
    input: ProvisionSchoolAccountInput
) {
    const normalizedEmail = input.email.toLowerCase().trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new SchoolAccountError(
            400,
            "A valid email address is required"
        );
    }

    if (input.password.length < 8) {
        throw new SchoolAccountError(
            400,
            "Password must be at least 8 characters"
        );
    }

    const db = getDatabase();

    const [tenant] = await db
        .select({
            id: tenants.id,
            slug: tenants.slug,
            isActive: tenants.isActive,
        })
        .from(tenants)
        .where(eq(tenants.id, input.tenantId))
        .limit(1);

    if (!tenant) {
        throw new SchoolAccountError(404, "School not found");
    }

    if (!tenant.isActive) {
        throw new SchoolAccountError(403, "School is inactive");
    }

    // Login looks up users by email alone, so an email can never be
    // shared across tenants.
    const [existingUser] = await db
        .select({
            id: users.id,
            tenantId: users.tenantId,
            name: users.name,
            isActive: users.isActive,
        })
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

    if (existingUser) {
        if (existingUser.tenantId !== tenant.id) {
            throw new SchoolAccountError(
                409,
                "Email already belongs to another school"
            );
        }

        if (!existingUser.isActive) {
            throw new SchoolAccountError(
                409,
                "Existing account is inactive; activate it explicitly"
            );
        }

        if (!input.allowExistingUser) {
            throw new SchoolAccountError(
                409,
                "Email already exists for this school"
            );
        }
    }

    const roleId = await prepareRoleAndPermissions(
        db,
        tenant.id,
        input.role
    );

    const passwordHash = await bcrypt.hash(input.password, 12);

    let userId: string;
    let name: string;
    let created = false;

    if (existingUser) {
        userId = existingUser.id;
        name = existingUser.name;

        if (input.updateExistingPassword) {
            await db
                .update(users)
                .set({ passwordHash, updatedAt: new Date() })
                .where(eq(users.id, userId));

            await db
                .update(refreshTokens)
                .set({ revokedAt: new Date() })
                .where(
                    and(
                        eq(refreshTokens.userId, userId),
                        isNull(refreshTokens.revokedAt)
                    )
                );
        }
    } else {
        name =
            input.name?.trim() ||
            normalizedEmail.split("@")[0] ||
            (input.role === "ACCOUNTANT"
                ? "Accountant"
                : "School Admin");

        const [createdUser] = await db
            .insert(users)
            .values({
                tenantId: tenant.id,
                name,
                email: normalizedEmail,
                passwordHash,
                isActive: true,
            })
            .returning({ id: users.id });

        userId = createdUser.id;
        created = true;
    }

    await db
        .insert(userRoles)
        .values({
            tenantId: tenant.id,
            userId,
            roleId,
        })
        .onConflictDoNothing({
            target: [userRoles.userId, userRoles.roleId],
        });

    return {
        userId,
        name,
        email: normalizedEmail,
        role: input.role,
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
        created,
    };
}

async function listSchoolAccounts(tenantId: string) {
    const db = getDatabase();

    const rows = await db
        .select({
            id: users.id,
            name: users.name,
            email: users.email,
            isActive: users.isActive,
            roleName: roles.name,
        })
        .from(users)
        .leftJoin(
            userRoles,
            and(
                eq(userRoles.userId, users.id),
                eq(userRoles.tenantId, tenantId)
            )
        )
        .leftJoin(roles, eq(roles.id, userRoles.roleId))
        .where(eq(users.tenantId, tenantId))
        .orderBy(users.email);

    const byUser = new Map<
        string,
        {
            id: string;
            name: string;
            email: string;
            isActive: boolean;
            roles: string[];
        }
    >();

    for (const row of rows) {
        let account = byUser.get(row.id);

        if (!account) {
            account = {
                id: row.id,
                name: row.name,
                email: row.email,
                isActive: row.isActive,
                roles: [],
            };
            byUser.set(row.id, account);
        }

        if (row.roleName && !account.roles.includes(row.roleName)) {
            account.roles.push(row.roleName);
        }
    }

    return Array.from(byUser.values());
}

async function resetPasswordForSchoolAccount(
    tenantId: string,
    userId: string,
    password: string
) {
    if (password.length < 8) {
        throw new SchoolAccountError(
            400,
            "Password must be at least 8 characters"
        );
    }

    const db = getDatabase();

    const [user] = await db
        .select({
            id: users.id,
            email: users.email,
            isActive: users.isActive,
        })
        .from(users)
        .where(and(eq(users.id, userId), eq(users.tenantId, tenantId)))
        .limit(1);

    if (!user) {
        throw new SchoolAccountError(
            404,
            "School account not found"
        );
    }

    if (!user.isActive) {
        throw new SchoolAccountError(
            409,
            "Account is inactive; activate it explicitly"
        );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await db
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, userId));

    await db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(
            and(
                eq(refreshTokens.userId, userId),
                isNull(refreshTokens.revokedAt)
            )
        );

    return { id: user.id, email: user.email };
}

export async function getSchoolAccounts(req: Request, res: Response) {
    try {
        const { id } = req.params;

        const [tenant] = await getDatabase()
            .select({ id: tenants.id })
            .from(tenants)
            .where(eq(tenants.id, id as string))
            .limit(1);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "School not found",
            });
        }

        const accounts = await listSchoolAccounts(tenant.id);

        res.setHeader("Cache-Control", "private, no-store");

        return res.status(200).json({
            success: true,
            data: accounts,
        });
    } catch (error) {
        console.error("Get school accounts error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to load school accounts",
        });
    }
}

export async function createSchoolAccount(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const { role, name, email, password } = req.body ?? {};

        if (!isSchoolAccountRole(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be SCHOOL_OWNER or ACCOUNTANT",
            });
        }

        if (typeof email !== "string" || typeof password !== "string") {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        if (name !== undefined && typeof name !== "string") {
            return res.status(400).json({
                success: false,
                message: "Name must be a string",
            });
        }

        const account = await provisionSchoolAccount({
            tenantId: id as string,
            role,
            email,
            password,
            name,
        });

        return res.status(201).json({
            success: true,
            message: `${role} account created or updated successfully`,
            data: account,
        });
    } catch (error) {
        if (error instanceof SchoolAccountError) {
            return res.status(error.status).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Create school account error:", error);
        return res.status(500).json({
            success: false,
            message: "School account provisioning failed",
        });
    }
}

export async function resetSchoolAccountPassword(
    req: Request,
    res: Response
) {
    try {
        const { id, userId } = req.params;
        const { password } = req.body ?? {};

        if (typeof password !== "string") {
            return res.status(400).json({
                success: false,
                message: "Password is required",
            });
        }

        const account = await resetPasswordForSchoolAccount(
            id as string,
            userId as string,
            password
        );

        return res.status(200).json({
            success: true,
            message: "Password reset successfully",
            data: account,
        });
    } catch (error) {
        if (error instanceof SchoolAccountError) {
            return res.status(error.status).json({
                success: false,
                message: error.message,
            });
        }

        console.error("Reset school account password error:", error);
        return res.status(500).json({
            success: false,
            message: "Password reset failed",
        });
    }
}