import "dotenv/config";
import bcrypt from "bcryptjs";
import { and, eq, inArray } from "drizzle-orm";

import {
    permissions,
    rolePermissions,
    roles,
    tenants,
    userRoles,
    users,
} from "@school-saas/database";

import { getDatabase } from "./config/db.js";

const ACCOUNTANT_ROLE_NAME = "ACCOUNTANT";
const REQUIRED_PERMISSION_NAMES = [
    "fee:read",
    "fee:collect",
    "finance:read",
    "finance:create",
] as const;

async function main() {
    const tenantSlug = process.env.ACCOUNTANT_TENANT_SLUG?.trim();
    const tenantId = process.env.ACCOUNTANT_TENANT_ID?.trim();
    const email = process.env.ACCOUNTANT_EMAIL?.toLowerCase().trim();
    const name = process.env.ACCOUNTANT_NAME?.trim() || "Accountant";
    const password = process.env.ACCOUNTANT_PASSWORD ?? "";
    const resetPassword =
        process.env.ACCOUNTANT_RESET_PASSWORD === "true";

    if (!tenantSlug && !tenantId) {
        throw new Error(
            "ACCOUNTANT_TENANT_SLUG or ACCOUNTANT_TENANT_ID must be set"
        );
    }

    if (!email) {
        throw new Error("ACCOUNTANT_EMAIL must be set");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("ACCOUNTANT_EMAIL must be a valid email address");
    }

    const db = getDatabase();

    const [tenant] = await db
        .select({
            id: tenants.id,
            schoolName: tenants.schoolName,
            isActive: tenants.isActive,
        })
        .from(tenants)
        .where(
            tenantSlug
                ? eq(tenants.slug, tenantSlug)
                : eq(tenants.id, tenantId as string)
        )
        .limit(1);

    if (!tenant) {
        throw new Error("Tenant not found");
    }

    if (!tenant.isActive) {
        throw new Error("Tenant is inactive");
    }

    const permissionValues = [
        {
            name: "fee:read",
            resource: "fee",
            action: "read",
        },
        {
            name: "fee:collect",
            resource: "fee",
            action: "collect",
        },
        {
            name: "finance:read",
            resource: "finance",
            action: "read",
        },
        {
            name: "finance:create",
            resource: "finance",
            action: "create",
        },
    ];

    await db
        .insert(permissions)
        .values(permissionValues)
        .onConflictDoNothing({
            target: permissions.name,
        });

    const permissionRecords = await db
        .select({
            id: permissions.id,
            name: permissions.name,
        })
        .from(permissions)
        .where(
            inArray(permissions.name, [
                ...REQUIRED_PERMISSION_NAMES,
            ])
        );

    if (
        permissionRecords.length !==
        REQUIRED_PERMISSION_NAMES.length
    ) {
        throw new Error(
            "Required fee permissions could not be prepared"
        );
    }

    await db
        .insert(roles)
        .values({
            tenantId: tenant.id,
            name: ACCOUNTANT_ROLE_NAME,
            description:
                "Accountant with fee collection and payment reporting access",
            isSystemRole: false,
        })
        .onConflictDoNothing({
            target: [roles.tenantId, roles.name],
        });

    const [accountantRole] = await db
        .select({ id: roles.id })
        .from(roles)
        .where(
            and(
                eq(roles.tenantId, tenant.id),
                eq(roles.name, ACCOUNTANT_ROLE_NAME)
            )
        )
        .limit(1);

    if (!accountantRole) {
        throw new Error("Accountant role could not be prepared");
    }

    await db
        .insert(rolePermissions)
        .values(
            permissionRecords.map((permission) => ({
                roleId: accountantRole.id,
                permissionId: permission.id,
            }))
        )
        .onConflictDoNothing({
            target: [
                rolePermissions.roleId,
                rolePermissions.permissionId,
            ],
        });

    const [existingUser] = await db
        .select({
            id: users.id,
            tenantId: users.tenantId,
            isActive: users.isActive,
        })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    let userId: string;
    let createdUser = false;

    if (existingUser) {
        if (existingUser.tenantId !== tenant.id) {
            throw new Error(
                "ACCOUNTANT_EMAIL already belongs to another tenant"
            );
        }

        if (!existingUser.isActive) {
            throw new Error(
                "Existing accountant user is inactive; activate it explicitly"
            );
        }

        userId = existingUser.id;

        if (resetPassword) {
            if (password.length < 8) {
                throw new Error(
                    "ACCOUNTANT_PASSWORD must be at least 8 characters"
                );
            }

            const passwordHash = await bcrypt.hash(password, 12);

            await db
                .update(users)
                .set({
                    passwordHash,
                    updatedAt: new Date(),
                })
                .where(eq(users.id, userId));
        }
    } else {
        if (password.length < 8) {
            throw new Error(
                "ACCOUNTANT_PASSWORD must be at least 8 characters"
            );
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const [created] = await db
            .insert(users)
            .values({
                tenantId: tenant.id,
                name,
                email,
                passwordHash,
                isActive: true,
            })
            .returning({ id: users.id });

        userId = created.id;
        createdUser = true;
    }

    await db
        .insert(userRoles)
        .values({
            tenantId: tenant.id,
            userId,
            roleId: accountantRole.id,
        })
        .onConflictDoNothing({
            target: [userRoles.userId, userRoles.roleId],
        });

    console.log("Accountant provisioning completed.");
    console.log(`School: ${tenant.schoolName}`);
    console.log(
        `Role: ${ACCOUNTANT_ROLE_NAME} (fee:read, fee:collect, finance:read, finance:create)`
    );
    console.log(`User: ${email} (${createdUser ? "created" : "existing"})`);
    process.exit(0);
}

main().catch((error) => {
    console.error(
        "Accountant provisioning failed:",
        error instanceof Error ? error.message : error
    );
    process.exit(1);
});
