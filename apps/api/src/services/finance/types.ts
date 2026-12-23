import { getDatabase } from "../../config/db.js";

export type FinanceDatabase = ReturnType<typeof getDatabase>;

// The transaction client exposes the same query surface as the database
// while running inside `db.transaction(...)`.
export type FinanceTransaction = Parameters<
    Parameters<FinanceDatabase["transaction"]>[0]
>[0];