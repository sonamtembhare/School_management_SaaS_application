import {
    pgTable,
    uuid,
    varchar,
    text,
    integer,
    timestamp,
    index,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const schoolGalleryImages = pgTable(
    "school_gallery_images",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        // One of: SCHOOL_BUILDING, CLASSROOMS, LABS, PLAYGROUND,
        // SCHOOL_OFFICE, CAFETERIA
        category: varchar("category", { length: 40 }).notNull(),

        objectKey: text("object_key").notNull(),

        // SHA-256 of the file bytes, used to block duplicate uploads
        // within the same tenant + category.
        contentHash: varchar("content_hash", { length: 64 }).notNull(),

        originalName: varchar("original_name", { length: 255 }),

        mimeType: varchar("mime_type", { length: 100 }).notNull(),

        fileSize: integer("file_size").notNull(),

        createdBy: uuid("created_by").references(() => users.id, {
            onDelete: "set null",
        }),

        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [
        index().on(table.tenantId, table.category),
        unique().on(table.tenantId, table.category, table.contentHash),
    ]
);
