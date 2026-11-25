import {
    pgTable,
    uuid,
    varchar,
    text,
    integer,
    timestamp,
} from "drizzle-orm/pg-core";
import { employees } from "./employees.js";

export const teacherProfiles = pgTable("teacher_profiles", {
    id: uuid("id").defaultRandom().primaryKey(),

    employeeId: uuid("employee_id")
        .notNull()
        .unique()
        .references(() => employees.id, { onDelete: "cascade" }),

    qualification: varchar("qualification", { length: 255 }),

    specialization: varchar("specialization", { length: 255 }),

    experienceYears: integer("experience_years").default(0),

    bio: text("bio"),

    createdAt: timestamp("created_at").defaultNow().notNull(),

    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});