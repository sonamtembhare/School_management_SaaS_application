
import ws from "ws";
import {
    neonConfig,
    Pool,
} from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema/index.js";

neonConfig.webSocketConstructor = ws;

export function createDatabase(databaseUrl: string) {
    const pool = new Pool({
        connectionString: databaseUrl,
    });

    return drizzle(pool, {
        schema,
    });
}
