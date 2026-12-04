
import {
    pgTable,
    uuid,
    varchar,
    text,
    date,
    boolean,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const students = pgTable(
    "students",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        tenantId: uuid("tenant_id")
            .notNull()
            .references(() => tenants.id, { onDelete: "cascade" }),

        userId: uuid("user_id").references(() => users.id, {
            onDelete: "set null",
        }),

        admissionNumber: varchar("admission_number", {
            length: 50,
        }).notNull(),

        firstName: varchar("first_name", { length: 100 }).notNull(),

        lastName: varchar("last_name", { length: 100 }),

        dateOfBirth: date("date_of_birth"),

        gender: varchar("gender", { length: 20 }),

        bloodGroup: varchar("blood_group", { length: 10 }),

        address: text("address"),

        admissionDate: date("admission_date").notNull(),

        // Student document storage keys
        aadhaarDocumentKey: text("aadhaar_document_key"),

        birthCertificateKey: text("birth_certificate_key"),

        studentPhotoKey: text("student_photo_key"),

        isActive: boolean("is_active").notNull().default(true),

        createdAt: timestamp("created_at").defaultNow().notNull(),

        updatedAt: timestamp("updated_at").defaultNow().notNull(),
    },
    (table) => [
        unique().on(table.tenantId, table.admissionNumber),
    ]
);
