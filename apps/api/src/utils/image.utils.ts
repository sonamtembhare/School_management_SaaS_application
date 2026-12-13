import { createHash } from "node:crypto";

// Content-based image validation. The client-supplied MIME type
// (multer's file.mimetype) is only a hint and must not be trusted;
// the real type is detected from the file signature (magic bytes).

export type DetectedImageMimeType =
    | "image/jpeg"
    | "image/png"
    | "image/webp";

export const SUPPORTED_IMAGE_MIME_TYPES: DetectedImageMimeType[] = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

export const SUPPORTED_IMAGE_MIME_LABEL = "JPG, PNG or WEBP";

export const MAX_SCHOOL_IMAGE_BYTES = 5 * 1024 * 1024;

function startsWith(bytes: Buffer, signature: number[]): boolean {
    if (bytes.length < signature.length) {
        return false;
    }

    return signature.every((byte, index) => bytes[index] === byte);
}

export function detectImageMimeType(
    buffer: Buffer | undefined
): DetectedImageMimeType | null {
    if (!buffer || buffer.length < 12) {
        return null;
    }

    // JPEG: FF D8 FF
    if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
        return "image/jpeg";
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        startsWith(buffer, [
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        ])
    ) {
        return "image/png";
    }

    // WEBP: "RIFF" .... "WEBP"
    if (
        startsWith(buffer, [0x52, 0x49, 0x46, 0x46]) &&
        buffer[8] === 0x57 &&
        buffer[9] === 0x45 &&
        buffer[10] === 0x42 &&
        buffer[11] === 0x50
    ) {
        return "image/webp";
    }

    return null;
}

export function hashImageContent(buffer: Buffer): string {
    return createHash("sha256").update(buffer).digest("hex");
}
