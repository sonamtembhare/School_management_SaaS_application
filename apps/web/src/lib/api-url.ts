const configured = process.env.NEXT_PUBLIC_API_URL?.trim();

const fallback =
    process.env.NODE_ENV === "production"
        ? "https://school-management-saa-s-application.vercel.app"
        : "http://localhost:5000";

export const API_BASE_URL = (configured || fallback).replace(/\/+$/, "");
