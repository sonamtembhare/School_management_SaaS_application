
import { createDatabase } from "@school-saas/database";

type Database = ReturnType<typeof createDatabase>;

let database: Database | null = null;

export function getDatabase(): Database {
    if (database) {
        return database;
    }

    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
        throw new Error("DATABASE_URL is missing");
    }

    database = createDatabase(databaseUrl);

    return database;
}
