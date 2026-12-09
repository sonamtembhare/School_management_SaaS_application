
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);

dotenv.config({
    path: path.resolve(currentDirectory, "../../.env"),
});

function getRequiredEnv(key: string): string {
    const value = process.env[key];

    if (!value) {
        throw new Error(`${key} is required`);
    }

    return value;
}

export const env = {
    // Server
    PORT: Number(process.env.PORT) || 5000,
    NODE_ENV: process.env.NODE_ENV ?? "development",

    // Database
    DATABASE_URL: getRequiredEnv("DATABASE_URL"),

    // JWT Authentication
    JWT_ACCESS_TOKEN_SECRET: getRequiredEnv(
        "JWT_ACCESS_TOKEN_SECRET"
    ),
    JWT_REFRESH_TOKEN_SECRET: getRequiredEnv(
        "JWT_REFRESH_TOKEN_SECRET"
    ),
    ACCESS_TOKEN_EXPIRES_IN:
        process.env.ACCESS_TOKEN_EXPIRES_IN ?? "15m",
    REFRESH_TOKEN_EXPIRES_IN:
        process.env.REFRESH_TOKEN_EXPIRES_IN ?? "7d",

    // Super Admin
    SUPER_ADMIN_EMAIL: getRequiredEnv("SUPER_ADMIN_EMAIL"),
    SUPER_ADMIN_PASSWORD: getRequiredEnv("SUPER_ADMIN_PASSWORD"),

    // Admin
    ADMIN_EMAIL: getRequiredEnv("ADMIN_EMAIL"),

    // Frontend
    CLIENT_URL:
        process.env.CLIENT_URL ?? "http://localhost:3000",

    // Cloudinary
    CLOUDINARY_CLOUD_NAME:
        process.env.CLOUDINARY_CLOUD_NAME ?? "",
    CLOUDINARY_API_KEY:
        process.env.CLOUDINARY_API_KEY ?? "",
    CLOUDINARY_API_SECRET:
        process.env.CLOUDINARY_API_SECRET ?? "",

    // Tigris Storage
    TIGRIS_REGION: process.env.TIGRIS_REGION ?? "",
    TIGRIS_BUCKET: process.env.TIGRIS_BUCKET ?? "",
    TIGRIS_ACCESS_KEY_ID:
        process.env.TIGRIS_ACCESS_KEY_ID ?? "",
    TIGRIS_SECRET_ACCESS_KEY:
        process.env.TIGRIS_SECRET_ACCESS_KEY ?? "",
};
