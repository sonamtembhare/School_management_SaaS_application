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

// Attribution for the illustrative/representative campus images used for
// the demo gallery. These are stock photos from Wikimedia Commons, not
// actual photographs of any specific school. Mirrors sources.md.
export type SchoolImageCredit = {
    category: SchoolGalleryCategory;
    title: string;
    author: string;
    license: string;
    licenseUrl: string;
    sourceUrl: string;
};

export const SCHOOL_IMAGE_CREDITS: SchoolImageCredit[] = [
    {
        category: "SCHOOL_BUILDING",
        title: "Government Primary School, Kovilur (Yercaud, Salem), India",
        author: "Yercaud-elango",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Primary_school-1-kovilur-yercaud-salem-India.jpg",
    },
    {
        category: "SCHOOL_BUILDING",
        title: "Government High School Adoor, Kerala - old building",
        author: "Ramjchandran",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Government_High_School_Adoor,_Kerala,_India_old_building.jpg",
    },
    {
        category: "CLASSROOMS",
        title: "Classroom in Mother's International School, Delhi",
        author: "Prateek Karandikar",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Classroom_in_Mother%27s_International_School,_Delhi.JPG",
    },
    {
        category: "CLASSROOMS",
        title: "A Classroom in a Government Primary school in Kerala",
        author: "Ramjchandran",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:A_Classroom_in_a_Government_Primary_school_in_Kerala.jpg",
    },
    {
        category: "LABS",
        title: "Kodaikanal International School - Chemistry Lab",
        author: "Rainer Halama",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Kodaikanal_International_School-04682.jpg",
    },
    {
        category: "LABS",
        title: "Kodaikanal International School - Physics Classroom / Science Lab",
        author: "Rainer Halama",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Kodaikanal_International_School-04687.jpg",
    },
    {
        category: "PLAYGROUND",
        title: "Junior playground in Mother's International School, Delhi",
        author: "Prateek Karandikar",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Junior_playground_in_Mother%27s_International_School,_Delhi.JPG",
    },
    {
        category: "PLAYGROUND",
        title: "St. Claire School Playground",
        author: "Jayant Chaturvedi",
        license: "CC BY-SA 3.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:St._Claire_School_Playground_-_panoramio.jpg",
    },
    {
        category: "SCHOOL_OFFICE",
        title: "Interior of an office in Tungching Elementary School",
        author: "othree",
        license: "CC BY 2.0",
        licenseUrl: "https://creativecommons.org/licenses/by/2.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:A_peek_of_the_interior_of_an_office_in_Tungching_Elementary_School_20100913.jpg",
    },
    {
        category: "SCHOOL_OFFICE",
        title: "Administration office table of Nahadah Primary School",
        author: "Knowledge and philosophy",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Administration_office_table_of_Nahadah_Primary_School.jpg",
    },
    {
        category: "CAFETERIA",
        title: "Mid-day meal, Government Primary School Asir, Sirsa, Haryana",
        author: "Mulkh Singh",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Mid_day_meal.jpg",
    },
    {
        category: "CAFETERIA",
        title: "Canteen at TLC School, Mysore",
        author: "Prof tpms",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
        sourceUrl:
            "https://commons.wikimedia.org/wiki/File:Canteen_at_TLC_School_Mysore.jpg",
    },
];
