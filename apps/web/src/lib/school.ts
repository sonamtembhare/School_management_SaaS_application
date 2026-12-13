// School branding + gallery shared types/constants.
// Keep categories in sync with apps/api/src/validators/school.validator.ts.

export const SCHOOL_GALLERY_CATEGORIES = [
    "SCHOOL_BUILDING",
    "CLASSROOMS",
    "LABS",
    "PLAYGROUND",
    "SCHOOL_OFFICE",
    "CAFETERIA",
] as const;

export type SchoolGalleryCategory =
    (typeof SCHOOL_GALLERY_CATEGORIES)[number];

export const SCHOOL_GALLERY_CATEGORY_LABELS: Record<
    SchoolGalleryCategory,
    string
> = {
    SCHOOL_BUILDING: "School Building",
    CLASSROOMS: "Classrooms",
    LABS: "Practical / Science Labs",
    PLAYGROUND: "Playground",
    SCHOOL_OFFICE: "School Office",
    CAFETERIA: "Lunch Area / Cafeteria",
};

export type SchoolProfile = {
    id: string;
    schoolName: string;
    slug: string;
    email: string;
    phone: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    hasProfileImage: boolean;
    profileImageUrl: string | null;
};

export type SchoolGalleryImage = {
    id: string;
    category: string;
    url: string | null;
    originalName: string | null;
    mimeType: string;
    fileSize: number;
    createdAt: string;
};

export type SchoolGalleryCategoryGroup = {
    category: SchoolGalleryCategory;
    label: string;
    count: number;
    images: SchoolGalleryImage[];
};

export type SchoolGalleryData = {
    total: number;
    categories: SchoolGalleryCategoryGroup[];
};

export type SkippedGalleryUpload = {
    originalName: string;
    reason: string;
};

export type UploadGalleryResult = {
    category: string;
    uploaded: SchoolGalleryImage[];
    skipped: SkippedGalleryUpload[];
};

export const SCHOOL_IMAGE_ACCEPT =
    "image/jpeg,image/png,image/webp";

export const MAX_SCHOOL_IMAGE_BYTES = 5 * 1024 * 1024;
