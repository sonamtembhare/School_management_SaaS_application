import { z } from "zod";

const RESERVED_SLUGS = new Set([
    "admin",
    "api",
    "dashboard",
    "login",
    "register",
    "super-admin",
    "www",
]);

export const emailSchema = z
    .string()
    .trim()
    .min(1, "Email is required")
    .max(255, "Email must be at most 255 characters")
    .email("Invalid email address");

export const nameSchema = z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(255, "Name must be at most 255 characters");

export const schoolNameSchema = z
    .string()
    .trim()
    .min(3, "School name must be at least 3 characters")
    .max(255, "School name must be at most 255 characters");

export const passwordSchema = z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[0-9]/, "Password must contain a number");

export const schoolSlugSchema = z
    .string()
    .transform((value) => value.trim().toLowerCase())
    .refine(
        (value) => value.length >= 3,
        "School slug must be at least 3 characters"
    )
    .refine(
        (value) => value.length <= 100,
        "School slug must be at most 100 characters"
    )
    .refine(
        (value) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value),
        "Use lowercase letters, numbers and single hyphens only"
    )
    .refine(
        (value) => !RESERVED_SLUGS.has(value),
        "This school slug is reserved"
    );

function optionalText(maxLength: number, label: string) {
    return z.preprocess(
        (value) => {
            if (value === null || value === undefined) {
                return undefined;
            }

            if (typeof value === "string") {
                const trimmed = value.trim();
                return trimmed.length === 0 ? undefined : trimmed;
            }

            return value;
        },
        z
            .string()
            .max(
                maxLength,
                `${label} must be at most ${maxLength} characters`
            )
            .optional()
    );
}

export const optionalPhoneSchema = optionalText(20, "Phone");

export const optionalAddressSchema = optionalText(1000, "Address");

export const optionalCitySchema = optionalText(100, "City");

export const optionalStateSchema = optionalText(100, "State");

export const optionalPincodeSchema = z.preprocess(
    (value) => {
        if (value === null || value === undefined) {
            return undefined;
        }

        if (typeof value === "string") {
            const trimmed = value.trim();
            return trimmed.length === 0 ? undefined : trimmed;
        }

        return value;
    },
    z
        .string()
        .regex(/^[0-9]{4,10}$/, "Pincode must contain 4 to 10 digits")
        .optional()
);
