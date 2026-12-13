
import multer from "multer";
import type { RequestHandler } from "express";

const allowedDocumentTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
];

const storage = multer.memoryStorage();

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024,
    },
    fileFilter: (_req, file, callback) => {
        if (!allowedDocumentTypes.includes(file.mimetype)) {
            return callback(
                new Error("Only PDF, JPG and PNG files are allowed")
            );
        }

        callback(null, true);
    },
});

export const uploadStudentDocuments: RequestHandler = upload.fields([
    { name: "aadhaarDocument", maxCount: 1 },
    { name: "birthCertificate", maxCount: 1 },
    { name: "studentPhoto", maxCount: 1 },
]);

// --------------------------------------------------
// School branding / gallery image uploads
// Images only. MIME type is still re-verified from file content
// in the controller before anything is stored.
// --------------------------------------------------

const allowedImageTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

const imageUpload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
    },
    fileFilter: (_req, file, callback) => {
        if (!allowedImageTypes.includes(file.mimetype)) {
            return callback(
                new Error("Only JPG, PNG and WEBP images are allowed")
            );
        }

        callback(null, true);
    },
});

export const uploadSchoolProfilePhoto: RequestHandler =
    imageUpload.single("profilePhoto");

export const uploadSchoolGalleryImages: RequestHandler =
    imageUpload.array("images", 10);
