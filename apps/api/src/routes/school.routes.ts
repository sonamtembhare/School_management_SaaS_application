import { Router } from "express";
import type { ErrorRequestHandler } from "express";
import multer from "multer";

import {
    getSchoolProfile,
    getSchoolGallery,
    uploadSchoolProfilePhotoController,
    uploadSchoolGalleryImagesController,
    deleteSchoolGalleryImageController,
} from "../controllers/school.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import {
    uploadSchoolProfilePhoto,
    uploadSchoolGalleryImages,
} from "../middleware/upload.middleware.js";
import {
    validate,
    validateParams,
} from "../middleware/validate.middleware.js";
import {
    uploadSchoolGallerySchema,
    schoolGalleryImageParamsSchema,
} from "../validators/school.validator.js";

const router = Router();

// Multer reports client-side upload problems (unsupported MIME type,
// size limit) via next(error). Convert those into 400 responses so the
// new upload flow rejects invalid files cleanly instead of returning a
// generic 500.
const handleUploadError: ErrorRequestHandler = (
    error,
    _req,
    res,
    next
) => {
    if (!error) {
        return next();
    }

    if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                success: false,
                message: "Image must be 5 MB or smaller",
            });
        }

        return res.status(400).json({
            success: false,
            message: "Invalid image upload",
        });
    }

    return res.status(400).json({
        success: false,
        message:
            error instanceof Error
                ? error.message
                : "Invalid image upload",
    });
};

router.use(authMiddleware);

// Reads: any authenticated user of the tenant (school name + gallery
// view). Tenant identity is derived server-side from the JWT.
router.get("/profile", getSchoolProfile);
router.get("/gallery", getSchoolGallery);

// Writes: only school administrators. school:update is granted to
// SCHOOL_OWNER alone; the role guard is defense in depth.
router.post(
    "/profile/photo",
    authorizePermissions("school:update"),
    authorizeRoles("SCHOOL_OWNER"),
    uploadSchoolProfilePhoto,
    handleUploadError,
    uploadSchoolProfilePhotoController
);

router.post(
    "/gallery",
    authorizePermissions("school:update"),
    authorizeRoles("SCHOOL_OWNER"),
    uploadSchoolGalleryImages,
    handleUploadError,
    validate(uploadSchoolGallerySchema),
    uploadSchoolGalleryImagesController
);

router.delete(
    "/gallery/:id",
    authorizePermissions("school:update"),
    authorizeRoles("SCHOOL_OWNER"),
    validateParams(schoolGalleryImageParamsSchema),
    deleteSchoolGalleryImageController
);

export default router;
