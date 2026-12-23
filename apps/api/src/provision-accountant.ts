import "dotenv/config";
import { eq } from "drizzle-orm";

import { tenants } from "@school-saas/database";

import { getDatabase } from "./config/db.js";
import {
    provisionSchoolAccount,
    SchoolAccountError,
} from "./controllers/super-admin.controller.js";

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

    const db = getDatabase();

    const [tenant] = await db
        .select({
            id: tenants.id,
            schoolName: tenants.schoolName,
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

    const account = await provisionSchoolAccount({
        tenantId: tenant.id,
        role: "ACCOUNTANT",
        email: email ?? "",
        name,
        password,
        allowExistingUser: true,
        updateExistingPassword: resetPassword,
    });

    console.log("Accountant provisioning completed.");
    console.log(`School: ${tenant.schoolName}`);
    console.log(
        "Role: ACCOUNTANT (fee:read, fee:collect, finance:read, finance:create)"
    );
    console.log(`User: ${account.email} (${account.created ? "created" : "existing"})`);
    process.exit(0);
}

main().catch((error) => {
    console.error(
        "Accountant provisioning failed:",
        error instanceof SchoolAccountError || error instanceof Error
            ? error.message
            : error
    );
    process.exit(1);
});
