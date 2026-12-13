import { z } from "zod";

// Canonical gallery categories. Keep in sync with the frontend
// category list in apps/web/src/lib/school.ts.
export const schoolGalleryCategories = [
    "SCHOOL_BUILDING",
    "CLASSROOMS",
    "LABS",
    "PLAYGROUND",
    "SCHOOL_OFFICE",
    "CAFETERIA",
] as const;

export const schoolGalleryCategorySchema = z.enum(
    schoolGalleryCategories
);

export const uploadSchoolGallerySchema = z.object({
    category: schoolGalleryCategorySchema,
});

export const schoolGalleryImageParamsSchema = z.object({
    id: z.string().uuid("Invalid gallery image ID"),
});

export type SchoolGalleryCategory = z.infer<
    typeof schoolGalleryCategorySchema
>;
export type UploadSchoolGalleryInput = z.infer<
    typeof uploadSchoolGallerySchema
>;
