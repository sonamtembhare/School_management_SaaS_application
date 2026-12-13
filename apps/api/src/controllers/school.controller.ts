import type { Request, Response } from "express";
import { and, asc, eq } from "drizzle-orm";

import { tenants, schoolGalleryImages } from "@school-saas/database";

import { getDatabase } from "../config/db.js";

import {
    uploadSchoolProfileImage,
    uploadSchoolGalleryImage,
    deleteSchoolImage,
    getSchoolImageUrl,
} from "../services/storage.service.js";

import {
    detectImageMimeType,
    hashImageContent,
    SUPPORTED_IMAGE_MIME_LABEL,
    MAX_SCHOOL_IMAGE_BYTES,
} from "../utils/image.utils.js";

import {
    schoolGalleryCategories,
    type SchoolGalleryCategory,
} from "../validators/school.validator.js";

const CATEGORY_LABELS: Record<SchoolGalleryCategory, string> = {
    SCHOOL_BUILDING: "School Building",
    CLASSROOMS: "Classrooms",
    LABS: "Practical / Science Labs",
    PLAYGROUND: "Playground",
    SCHOOL_OFFICE: "School Office",
    CAFETERIA: "Lunch Area / Cafeteria",
};

type SkippedUpload = {
    originalName: string;
    reason: string;
};

function isUniqueViolation(error: unknown): boolean {
    if (typeof error !== "object" || error === null) {
        return false;
    }

    const direct = (error as { code?: unknown }).code;

    if (direct === "23505") {
        return true;
    }

    const cause = (error as { cause?: { code?: unknown } }).cause;

    return cause?.code === "23505";
}

// Tenant identity always comes from the authenticated server-side
// user (verified JWT), never from the request body/params/query.
function requireTenantId(
    req: Request,
    res: Response
): string | null {
    const tenantId = req.user?.tenantId;

    if (!tenantId) {
        res.status(403).json({
            success: false,
            message: "School tenant is required",
        });

        return null;
    }

    return tenantId;
}

export async function getSchoolProfile(req: Request, res: Response) {
    try {
        const tenantId = requireTenantId(req, res);

        if (!tenantId) {
            return;
        }

        const db = getDatabase();

        const [school] = await db
            .select({
                id: tenants.id,
                schoolName: tenants.schoolName,
                slug: tenants.slug,
                email: tenants.email,
                phone: tenants.phone,
                address: tenants.address,
                city: tenants.city,
                state: tenants.state,
                pincode: tenants.pincode,
                profileImageKey: tenants.profileImageKey,
            })
            .from(tenants)
            .where(eq(tenants.id, tenantId))
            .limit(1);

        if (!school) {
            return res.status(404).json({
                success: false,
                message: "School not found",
            });
        }

        let profileImageUrl: string | null = null;

        if (school.profileImageKey) {
            try {
                profileImageUrl = await getSchoolImageUrl(
                    school.profileImageKey
                );
            } catch (error) {
                console.error(
                    "School profile image signing error:",
                    error
                );
            }
        }

        res.setHeader("Cache-Control", "private, no-store");

        return res.status(200).json({
            success: true,
            message: "School profile fetched successfully",
            data: {
                id: school.id,
                schoolName: school.schoolName,
                slug: school.slug,
                email: school.email,
                phone: school.phone,
                address: school.address,
                city: school.city,
                state: school.state,
                pincode: school.pincode,
                hasProfileImage: Boolean(school.profileImageKey),
                profileImageUrl,
            },
        });
    } catch (error) {
        console.error("Get school profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch school profile",
        });
    }
}

export async function getSchoolGallery(req: Request, res: Response) {
    try {
        const tenantId = requireTenantId(req, res);

        if (!tenantId) {
            return;
        }

        const db = getDatabase();

        const rows = await db
            .select({
                id: schoolGalleryImages.id,
                category: schoolGalleryImages.category,
                objectKey: schoolGalleryImages.objectKey,
                originalName: schoolGalleryImages.originalName,
                mimeType: schoolGalleryImages.mimeType,
                fileSize: schoolGalleryImages.fileSize,
                createdAt: schoolGalleryImages.createdAt,
            })
            .from(schoolGalleryImages)
            .where(eq(schoolGalleryImages.tenantId, tenantId))
            .orderBy(asc(schoolGalleryImages.createdAt));

        const withUrls = await Promise.all(
            rows.map(async (row) => {
                let url: string | null = null;

                try {
                    url = await getSchoolImageUrl(row.objectKey);
                } catch (error) {
                    console.error(
                        "Gallery image signing error:",
                        error
                    );
                }

                return {
                    id: row.id,
                    category: row.category,
                    url,
                    originalName: row.originalName,
                    mimeType: row.mimeType,
                    fileSize: row.fileSize,
                    createdAt: row.createdAt,
                };
            })
        );

        const categories = schoolGalleryCategories.map(
            (category) => {
                const images = withUrls.filter(
                    (image) => image.category === category
                );

                return {
                    category,
                    label: CATEGORY_LABELS[category],
                    count: images.length,
                    images,
                };
            }
        );

        res.setHeader("Cache-Control", "private, no-store");

        return res.status(200).json({
            success: true,
            message: "School gallery fetched successfully",
            data: {
                total: withUrls.length,
                categories,
            },
        });
    } catch (error) {
        console.error("Get school gallery error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch school gallery",
        });
    }
}

export async function uploadSchoolProfilePhotoController(
    req: Request,
    res: Response
) {
    try {
        const tenantId = requireTenantId(req, res);

        if (!tenantId) {
            return;
        }

        const file = req.file;

        if (!file) {
            return res.status(400).json({
                success: false,
                message: "A profile photo file is required",
            });
        }

        if (file.size > MAX_SCHOOL_IMAGE_BYTES) {
            return res.status(400).json({
                success: false,
                message: "Image must be 5 MB or smaller",
            });
        }

        const detectedType = detectImageMimeType(file.buffer);

        if (!detectedType) {
            return res.status(400).json({
                success: false,
                message: `Unsupported image. Allowed formats: ${SUPPORTED_IMAGE_MIME_LABEL}.`,
            });
        }

        const db = getDatabase();

        const [school] = await db
            .select({
                id: tenants.id,
                profileImageKey: tenants.profileImageKey,
            })
            .from(tenants)
            .where(eq(tenants.id, tenantId))
            .limit(1);

        if (!school) {
            return res.status(404).json({
                success: false,
                message: "School not found",
            });
        }

        let newKey: string | null = null;
        let persisted = false;

        try {
            newKey = await uploadSchoolProfileImage(
                tenantId,
                file,
                detectedType
            );

            const [updated] = await db
                .update(tenants)
                .set({
                    profileImageKey: newKey,
                    updatedAt: new Date(),
                })
                .where(eq(tenants.id, tenantId))
                .returning({
                    profileImageKey: tenants.profileImageKey,
                });

            if (!updated) {
                throw new Error("PROFILE_UPDATE_FAILED");
            }

            persisted = true;

            // Old image is removed only after the new object and the
            // database update both succeeded.
            if (
                school.profileImageKey &&
                school.profileImageKey !== newKey
            ) {
                try {
                    await deleteSchoolImage(
                        school.profileImageKey
                    );
                } catch (error) {
                    console.error(
                        "Old school profile image cleanup error:",
                        error
                    );
                }
            }
        } catch (error) {
            // Remove the freshly uploaded object if it was never
            // persisted, so no orphan is left behind.
            if (newKey && !persisted) {
                try {
                    await deleteSchoolImage(newKey);
                } catch (cleanupError) {
                    console.error(
                        "School profile upload cleanup error:",
                        cleanupError
                    );
                }
            }

            throw error;
        }

        let profileImageUrl: string | null = null;

        try {
            profileImageUrl = await getSchoolImageUrl(newKey);
        } catch (error) {
            console.error("School profile image signing error:", error);
        }

        return res.status(200).json({
            success: true,
            message: "School profile photo updated successfully",
            data: {
                hasProfileImage: true,
                profileImageUrl,
            },
        });
    } catch (error) {
        console.error("Upload school profile photo error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to upload school profile photo",
        });
    }
}

export async function uploadSchoolGalleryImagesController(
    req: Request,
    res: Response
) {
    // Objects uploaded but not yet persisted (cleaned up on failure).
    const pendingKeys: string[] = [];

    try {
        const tenantId = requireTenantId(req, res);

        if (!tenantId) {
            return;
        }

        const category = req.body.category as SchoolGalleryCategory;

        if (!schoolGalleryCategories.includes(category)) {
            return res.status(400).json({
                success: false,
                message: "Valid gallery category is required",
            });
        }

        const files =
            (req.files as Express.Multer.File[] | undefined) ?? [];

        if (files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one image is required",
            });
        }

        const db = getDatabase();

        const uploaded: Array<Record<string, unknown>> = [];
        const skipped: SkippedUpload[] = [];

        for (const file of files) {
            const originalName =
                file.originalname?.slice(0, 255) || "image";

            if (file.size > MAX_SCHOOL_IMAGE_BYTES) {
                skipped.push({
                    originalName,
                    reason: "Image exceeds the 5 MB limit",
                });
                continue;
            }

            const detectedType = detectImageMimeType(file.buffer);

            if (!detectedType) {
                skipped.push({
                    originalName,
                    reason: `Unsupported format. Allowed: ${SUPPORTED_IMAGE_MIME_LABEL}.`,
                });
                continue;
            }

            const contentHash = hashImageContent(file.buffer);

            const [existing] = await db
                .select({ id: schoolGalleryImages.id })
                .from(schoolGalleryImages)
                .where(
                    and(
                        eq(schoolGalleryImages.tenantId, tenantId),
                        eq(schoolGalleryImages.category, category),
                        eq(
                            schoolGalleryImages.contentHash,
                            contentHash
                        )
                    )
                )
                .limit(1);

            if (existing) {
                skipped.push({
                    originalName,
                    reason: "Duplicate image already in this category",
                });
                continue;
            }

            const objectKey = await uploadSchoolGalleryImage(
                tenantId,
                category,
                file,
                detectedType
            );

            pendingKeys.push(objectKey);

            try {
                const [record] = await db
                    .insert(schoolGalleryImages)
                    .values({
                        tenantId,
                        category,
                        objectKey,
                        contentHash,
                        originalName,
                        mimeType: detectedType,
                        fileSize: file.size,
                        createdBy: req.user?.userId ?? null,
                    })
                    .returning({
                        id: schoolGalleryImages.id,
                        originalName: schoolGalleryImages.originalName,
                        mimeType: schoolGalleryImages.mimeType,
                        fileSize: schoolGalleryImages.fileSize,
                        createdAt: schoolGalleryImages.createdAt,
                    });

                // Persisted successfully: no longer a pending object.
                const pendingIndex = pendingKeys.indexOf(objectKey);

                if (pendingIndex >= 0) {
                    pendingKeys.splice(pendingIndex, 1);
                }

                let url: string | null = null;

                try {
                    url = await getSchoolImageUrl(objectKey);
                } catch (error) {
                    console.error(
                        "Gallery image signing error:",
                        error
                    );
                }

                uploaded.push({ ...record, category, url });
            } catch (insertError) {
                // Insert failed (e.g. unique race): remove the object
                // just uploaded so it does not become an orphan.
                const pendingIndex = pendingKeys.indexOf(objectKey);

                if (pendingIndex >= 0) {
                    pendingKeys.splice(pendingIndex, 1);
                }

                try {
                    await deleteSchoolImage(objectKey);
                } catch (cleanupError) {
                    console.error(
                        "Gallery image cleanup error:",
                        cleanupError
                    );
                }

                skipped.push({
                    originalName,
                    reason: isUniqueViolation(insertError)
                        ? "Duplicate image already in this category"
                        : "Failed to save image",
                });
            }
        }

        if (uploaded.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No images were uploaded",
                data: { category, uploaded, skipped },
            });
        }

        return res.status(201).json({
            success: true,
            message: `${uploaded.length} image(s) uploaded successfully`,
            data: { category, uploaded, skipped },
        });
    } catch (error) {
        // Clean up any objects uploaded but never persisted.
        await Promise.all(
            pendingKeys.map(async (key) => {
                try {
                    await deleteSchoolImage(key);
                } catch (cleanupError) {
                    console.error(
                        "Gallery upload cleanup error:",
                        cleanupError
                    );
                }
            })
        );

        console.error("Upload school gallery images error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to upload school gallery images",
        });
    }
}

export async function deleteSchoolGalleryImageController(
    req: Request,
    res: Response
) {
    try {
        const tenantId = requireTenantId(req, res);

        if (!tenantId) {
            return;
        }

        const validated = res.locals.validatedParams as
            | { id: string }
            | undefined;
        const imageId =
            validated?.id ??
            (typeof req.params.id === "string"
                ? req.params.id
                : "");

        if (!imageId) {
            return res.status(400).json({
                success: false,
                message: "Valid gallery image ID is required",
            });
        }

        const db = getDatabase();

        // Ownership check: the image must belong to this tenant.
        const [image] = await db
            .select({
                id: schoolGalleryImages.id,
                objectKey: schoolGalleryImages.objectKey,
            })
            .from(schoolGalleryImages)
            .where(
                and(
                    eq(schoolGalleryImages.id, imageId),
                    eq(schoolGalleryImages.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!image) {
            return res.status(404).json({
                success: false,
                message: "Gallery image not found",
            });
        }

        const [deleted] = await db
            .delete(schoolGalleryImages)
            .where(
                and(
                    eq(schoolGalleryImages.id, imageId),
                    eq(schoolGalleryImages.tenantId, tenantId)
                )
            )
            .returning({ id: schoolGalleryImages.id });

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Gallery image not found",
            });
        }

        // Best-effort object removal after the record is gone.
        try {
            await deleteSchoolImage(image.objectKey);
        } catch (cleanupError) {
            console.error(
                "Gallery image object cleanup error:",
                cleanupError
            );
        }

        return res.status(200).json({
            success: true,
            message: "Gallery image deleted successfully",
            data: { id: deleted.id },
        });
    } catch (error) {
        console.error("Delete school gallery image error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete school gallery image",
        });
    }
}
