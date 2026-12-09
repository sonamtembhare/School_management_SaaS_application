import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import {
    users,
    roles,
    userRoles,
} from "@school-saas/database";
import { getDatabase } from "./config/db.js";

interface SuperAdminCreds {
    email: string;
    password: string;
}

async function main() {
    const email: string = process.env.SUPER_ADMIN_EMAIL!;
    const password: string = process.env.SUPER_ADMIN_PASSWORD!;

    // Validate inputs exist (never hardcode or log credentials)
    if (!email || !password) {
        console.error("SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set in .env");
        process.exit(1);
    }

    const db = getDatabase();

    // Check if a Super Admin user already exists with this email
    // (tenantless check - no tenantId filter)
    const [existingUser] = await db
        .select({ id: users.id, email: users.email })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    if (existingUser) {
        console.log("Super Admin account already exists. Bootstrap aborted.");
        process.exit(0);
    }

    // Hash the password using the project's existing bcrypt setup (12 salt rounds)
    const passwordHash = await bcrypt.hash(password, 12);

    // Create a tenantless SUPER_ADMIN user
    // tenantId is null -> global/tenantless SUPER_ADMIN
    const newUserValues: typeof users.$inferInsert = {
        email,
        passwordHash,
        name: email.split("@")[0] || "Super Admin",
        tenantId: null,
    };
    const [newUser] = await db
        .insert(users)
        .values(newUserValues)
        .returning({ id: users.id, email: users.email, tenantId: users.tenantId });

    // Create a tenantless SUPER_ADMIN role
    // tenantId is null -> global role, not tied to any school
    const superAdminRoleValues: typeof roles.$inferInsert = {
        name: "SUPER_ADMIN",
        description: "Super Administrator with platform-wide access (tenantless)",
        isSystemRole: true,
        tenantId: null,
    };
    const [superAdminRole] = await db
        .insert(roles)
        .values(superAdminRoleValues)
        .returning({ id: roles.id });

    // Assign the SUPER_ADMIN role to the user with null tenantId
    // tenantId is null -> global role assignment
    const userRolesValues: typeof userRoles.$inferInsert = {
        tenantId: null,
        userId: newUser.id,
        roleId: superAdminRole.id,
    };
    await db.insert(userRoles).values(userRolesValues);

    console.log("Super Admin bootstrap completed successfully.");
    console.log("Tenantless global SUPER_ADMIN account created with platform-wide access.");
    console.log("Existing school admin authentication and tenant isolation preserved.");
    process.exit(0);
}

main().catch((error) => {
    console.error("Super Admin bootstrap failed:", error);
    process.exit(1);
});