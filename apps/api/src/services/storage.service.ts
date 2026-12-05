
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