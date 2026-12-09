
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
    path: path.resolve(process.cwd(), "../../apps/api/.env"),
});

import { eq, and } from "drizzle-orm";
import { createDatabase } from "./client.js";
import { permissions } from "./schema/permissions.js";
import { rolePermissions } from "./schema/role-permissions.js";
import { roles } from "./schema/roles.js";
import { defaultPermissions } from "./constants/permission.js";
import { tenants } from "./schema/tenants.js";
import { academicSessions } from "./schema/academic-sessions.js";
import { classes } from "./schema/classes.js";
import { sections } from "./schema/sections.js";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing");
}

const db = createDatabase(databaseUrl);

async function seed() {
    console.log("Database seeding started");

    // Fetch tenant
    const existingTenants = await db.select().from(tenants);
    console.log("Tenants found:", existingTenants.length);

    const tenant = existingTenants[0];

    if (!tenant) {
        throw new Error("Tenant not found");
    }

    // Fetch academic session for this tenant
    const existingSessions = await db
        .select()
        .from(academicSessions)
        .where(eq(academicSessions.tenantId, tenant.id));

    const session =
        existingSessions.find((item) => item.isCurrent) ??
        existingSessions[0];

    if (!session) {
        throw new Error("Academic session not found");
    }

    console.log("Academic session:", session.name);

    // Seed permissions
    await db
        .insert(permissions)
        .values([...defaultPermissions])
        .onConflictDoNothing({
            target: permissions.name,
        });

    console.log("Default permissions prepared");

    // Grant every default permission to existing SCHOOL_OWNER roles.
    // Registration does this for new schools; keeping it idempotent here
    // ensures existing owners receive newly added permissions.
    const ownerRoles = await db
        .select({ id: roles.id, tenantId: roles.tenantId })
        .from(roles)
        .where(eq(roles.name, "SCHOOL_OWNER"));

    const permissionRecords = await db
        .select({
            id: permissions.id,
            name: permissions.name,
        })
        .from(permissions);

    const defaultPermissionNames = new Set<string>(
        defaultPermissions.map((permission) => permission.name)
    );

    const defaultPermissionRecords = permissionRecords.filter(
        (permission) => defaultPermissionNames.has(permission.name)
    );

    if (
        ownerRoles.length > 0 &&
        defaultPermissionRecords.length > 0
    ) {
        await db
            .insert(rolePermissions)
            .values(
                ownerRoles.flatMap((role) =>
                    defaultPermissionRecords.map((permission) => ({
                        roleId: role.id,
                        permissionId: permission.id,
                    }))
                )
            )
            .onConflictDoNothing({
                target: [
                    rolePermissions.roleId,
                    rolePermissions.permissionId,
                ],
            });
    }

    console.log("SCHOOL_OWNER permissions prepared");

    // Create Classes 1 to 10
    for (let i = 1; i <= 10; i++) {
        const className = `Class ${i}`;

        await db
            .insert(classes)
            .values({
                tenantId: tenant.id,
                name: className,
                numericValue: i,
            })
            .onConflictDoNothing({
                target: [classes.tenantId, classes.name],
            });

        const [existingClass] = await db
            .select()
            .from(classes)
            .where(
                and(
                    eq(classes.tenantId, tenant.id),
                    eq(classes.name, className)
                )
            );

        if (!existingClass) {
            throw new Error(`${className} could not be created`);
        }

        // Create Sections A, B, C
        const sectionNames = ["A", "B", "C"];

        for (const sectionName of sectionNames) {
            await db
                .insert(sections)
                .values({
                    tenantId: tenant.id,
                    classId: existingClass.id,
                    academicSessionId: session.id,
                    name: sectionName,
                    capacity: 40,
                })
                .onConflictDoNothing({
                    target: [
                        sections.tenantId,
                        sections.classId,
                        sections.academicSessionId,
                        sections.name,
                    ],
                });
        }

        console.log(`${className}: Sections A, B, C prepared`);
    }

    console.log("10 Classes and 30 Sections prepared");
}

seed()
    .then(() => {
        console.log("Database seeding completed");
        process.exit(0);
    })
    .catch((error) => {
        console.error("Database seeding failed:", error);
        process.exit(1);
    });
