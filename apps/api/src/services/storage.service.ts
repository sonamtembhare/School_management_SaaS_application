
import {
    S3Client,
    PutObjectCommand,
    DeleteObjectCommand,
    GetObjectCommand,

} from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import path from "node:path";
import dotenv from "dotenv";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
dotenv.config({
    path: new URL("../../.env", import.meta.url),
});
const endpoint = process.env.TIGRIS_ENDPOINT;
const bucket = process.env.TIGRIS_BUCKET;
const accessKeyId = process.env.TIGRIS_ACCESS_KEY_ID;
const secretAccessKey = process.env.TIGRIS_SECRET_ACCESS_KEY;

if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("Tigris storage environment variables are missing");
}

const s3Client = new S3Client({
    endpoint,
    region: process.env.TIGRIS_REGION || "auto",
    credentials: {
        accessKeyId,
        secretAccessKey,
    },
});

export const uploadStudentDocument = async (
    studentId: string,
    documentType: string,
    file: Express.Multer.File
) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const key = `students/${studentId}/${documentType}/${randomUUID()}${extension}`;

    await s3Client.send(
        new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
        })
    );

    return key;
};

export const deleteStudentDocument = async (key: string) => {
    await s3Client.send(
        new DeleteObjectCommand({
            Bucket: bucket,
            Key: key,
        })
    );
};
export const getStudentDocumentUrl = async (key: string) => {
    const command = new GetObjectCommand({
        Bucket: bucket,
        Key: key,
    });

    return getSignedUrl(s3Client, command, {
        expiresIn: 60,
    });
};

// --------------------------------------------------
// School branding / gallery images
// Reuses the same Tigris S3 client as student documents.
// --------------------------------------------------

// Signed image URLs are short-lived (15 minutes).
export const SCHOOL_IMAGE_URL_EXPIRY_SECONDS = 15 * 60;

const SCHOOL_IMAGE_EXTENSION_BY_MIME: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
};

function resolveSchoolImageExtension(mimeType: string): string | null {
    return SCHOOL_IMAGE_EXTENSION_BY_MIME[mimeType] ?? null;
}

function sanitizeFolderSegment(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9_-]/g, "");
}

async function putSchoolImageObject(
    key: string,
    file: Express.Multer.File,
    mimeType: string
) {
    await s3Client.send(
        new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: file.buffer,
            ContentType: mimeType,
        })
    );
}

export const uploadSchoolProfileImage = async (
    tenantId: string,
    file: Express.Multer.File,
    mimeType: string
) => {
    const extension = resolveSchoolImageExtension(mimeType);

    if (!extension) {
        throw new Error("UNSUPPORTED_IMAGE_TYPE");
    }

    // Never trust user-supplied filenames; key is a namespaced UUID.
    const key = `schools/${sanitizeFolderSegment(
        tenantId
    )}/profile/${randomUUID()}${extension}`;

    await putSchoolImageObject(key, file, mimeType);

    return key;
};

export const uploadSchoolGalleryImage = async (
    tenantId: string,
    category: string,
    file: Express.Multer.File,
    mimeType: string
) => {
    const extension = resolveSchoolImageExtension(mimeType);

    if (!extension) {
        throw new Error("UNSUPPORTED_IMAGE_TYPE");
    }

    const key = `schools/${sanitizeFolderSegment(
        tenantId
    )}/gallery/${sanitizeFolderSegment(category)}/${randomUUID()}${extension}`;

    await putSchoolImageObject(key, file, mimeType);

    return key;
};

export const deleteSchoolImage = async (key: string) => {
    await s3Client.send(
        new DeleteObjectCommand({
            Bucket: bucket,
            Key: key,
        })
    );
};

export const getSchoolImageUrl = async (key: string) => {
    const command = new GetObjectCommand({
        Bucket: bucket,
        Key: key,
    });

    return getSignedUrl(s3Client, command, {
        expiresIn: SCHOOL_IMAGE_URL_EXPIRY_SECONDS,
    });
};