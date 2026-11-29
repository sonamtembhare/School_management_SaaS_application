import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
    path: path.resolve(process.cwd(), "../../apps/api/.env"),
});

import { createDatabase } from "./client.js";
import { permissions } from "./schema/permissions.js";
import { defaultPermissions } from "./constants/permission.js";


const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing");
}

const db = createDatabase(databaseUrl);

async function seed() {
    console.log("Database seeding started");

    await db
        .insert(permissions)
        .values([...defaultPermissions])
        .onConflictDoNothing({
            target: permissions.name,
        });

    console.log("Default permissions prepared");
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
