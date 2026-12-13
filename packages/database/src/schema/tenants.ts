import {
    pgTable,
    uuid,
    varchar,
    text,
    boolean,
    timestamp,
} from "drizzle-orm/pg-core";

export const tenants = pgTable("tenants", {
    id: uuid("id").defaultRandom().primaryKey(),

    schoolName: varchar("school_name", { length: 255 }).notNull(),

    slug: varchar("slug", { length: 100 }).notNull().unique(),

    email: varchar("email", { length: 255 }).notNull().unique(),

    phone: varchar("phone", { length: 20 }),

    address: text("address"),

    city: varchar("city", { length: 100 }),

    state: varchar("state", { length: 100 }),

    pincode: varchar("pincode", { length: 10 }),

    // Main school profile / branding photo object key (Tigris)
    profileImageKey: text("profile_image_key"),

    isActive: boolean("is_active").notNull().default(true),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});