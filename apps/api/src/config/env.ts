import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);

dotenv.config({
    path: path.resolve(currentDirectory, "apps/api/.env"),
});

function getRequiredEnv(key: string): string {
    const value = process.env[key];

    if (!value) {
        throw new Error(`${key} is required`);
    }

    return value;
}

export const env = {
    PORT: Number(process.env.PORT) || 5000,

    JWT_ACCESS_TOKEN_SECRET: getRequiredEnv(
        "JWT_ACCESS_TOKEN_SECRET"
    ),

    JWT_REFRESH_TOKEN_SECRET: getRequiredEnv(
        "JWT_REFRESH_TOKEN_SECRET"
    ),

    ACCESS_TOKEN_EXPIRES_IN: "15m",

    REFRESH_TOKEN_EXPIRES_IN: "7d",
};