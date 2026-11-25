
import { z } from "zod";

export const registerSchema = z.object({
    schoolName: z.string().min(3, "School name must be at least 3 characters"),
    schoolSlug: z
        .string()
        .min(3, "School slug must be at least 3 characters")
        .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens only"),
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    phone: z.string().optional(),
});

export const loginSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
});

export const refreshTokenSchema = z.object({
    refreshToken: z.string().min(1, "Refresh token is required"),
});
export const logoutSchema = z.object({
    refreshToken: z.string().min(1, "Refresh token is required"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
