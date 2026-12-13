"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import {
    AlertCircle,
    CheckCircle2,
    ImagePlus,
    Loader2,
    RefreshCw,
    Trash2,
    Upload,
} from "lucide-react";

import { API_BASE_URL } from "@/lib/api-url";
import { api } from "@/lib/api";
import {
    MAX_SCHOOL_IMAGE_BYTES,
    SCHOOL_GALLERY_CATEGORIES,
    SCHOOL_GALLERY_CATEGORY_LABELS,
    SCHOOL_IMAGE_ACCEPT,
    type SchoolGalleryCategory,
    type SchoolGalleryData,
    type SchoolGalleryImage,
    type SchoolProfile,
    type SkippedGalleryUpload,
} from "@/lib/school";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Feedback = { type: "success" | "error"; text: string } | null;

type PreviewFile = { file: File; preview: string };

function uploadWithProgress(
    url: string,
    formData: FormData,
    onProgress: (percent: number) => void
): Promise<unknown> {
    return new Promise((resolve, reject) => {
        const token =
            typeof window !== "undefined"
                ? localStorage.getItem("accessToken")
                : null;

        if (!token) {
            reject(new Error("Please sign in again to upload."));
            return;
        }

        const xhr = new XMLHttpRequest();
        xhr.open("POST", url);
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                onProgress(
                    Math.round((event.loaded / event.total) * 100)
                );
            }
        };

        xhr.onload = () => {
            let parsed: {
                success?: boolean;
                message?: string;
            } | null = null;

            try {
                parsed = JSON.parse(xhr.responseText);
            } catch {
                parsed = null;
            }

            if (
                xhr.status >= 200 &&
                xhr.status < 300 &&
                parsed?.success
            ) {
                resolve(parsed);
                return;
            }

            reject(
                new Error(
                    parsed?.message ||
                        `Upload failed (status ${xhr.status})`
                )
            );
        };

        xhr.onerror = () =>
            reject(new Error("Network error during upload."));
        xhr.send(formData);
    });
}

function validateFile(file: File): string | null {
    if (!ALLOWED_TYPES.includes(file.type)) {
        return "Unsupported format. Use JPG, PNG or WEBP.";
    }

    if (file.size > MAX_SCHOOL_IMAGE_BYTES) {
        return "Image must be 5 MB or smaller.";
    }

    return null;
}

export function SchoolImageManager({
    open,
    onOpenChange,
    profile,
    gallery,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    profile?: SchoolProfile | null;
    gallery?: SchoolGalleryData;
}) {
    const dispatch = useDispatch();

    const [category, setCategory] =
        useState<SchoolGalleryCategory>("SCHOOL_BUILDING");

    const [profileFile, setProfileFile] = useState<File | null>(
        null
    );
    const [profilePreview, setProfilePreview] = useState<
        string | null
    >(null);
    const [profileProgress, setProfileProgress] = useState(0);
    const [profileBusy, setProfileBusy] = useState(false);
    const [profileFeedback, setProfileFeedback] =
        useState<Feedback>(null);

    const [galleryFiles, setGalleryFiles] = useState<PreviewFile[]>(
        []
    );
    const [galleryProgress, setGalleryProgress] = useState(0);
    const [galleryBusy, setGalleryBusy] = useState(false);
    const [galleryFeedback, setGalleryFeedback] =
        useState<Feedback>(null);
    const [skipped, setSkipped] = useState<SkippedGalleryUpload[]>([]);

    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    const profilePreviewRef = useRef<string | null>(null);
    const galleryPreviewsRef = useRef<string[]>([]);

    useEffect(() => {
        profilePreviewRef.current = profilePreview;
    }, [profilePreview]);

    useEffect(() => {
        galleryPreviewsRef.current = galleryFiles.map(
            (item) => item.preview
        );
    }, [galleryFiles]);

    // Revoke object URLs on unmount.
    useEffect(() => {
        return () => {
            if (profilePreviewRef.current) {
                URL.revokeObjectURL(profilePreviewRef.current);
            }
            galleryPreviewsRef.current.forEach((url) =>
                URL.revokeObjectURL(url)
            );
        };
    }, []);

    const currentCategoryImages = useMemo<SchoolGalleryImage[]>(
        () =>
            gallery?.categories.find(
                (group) => group.category === category
            )?.images ?? [],
        [gallery, category]
    );

    const resetProfileFile = () => {
        if (profilePreview) {
            URL.revokeObjectURL(profilePreview);
        }
        setProfileFile(null);
        setProfilePreview(null);
        setProfileProgress(0);
    };

    const resetGalleryFiles = () => {
        galleryFiles.forEach((item) =>
            URL.revokeObjectURL(item.preview)
        );
        setGalleryFiles([]);
        setGalleryProgress(0);
    };

    const handleProfileFileChange = (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];
        event.target.value = "";

        if (!file) {
            return;
        }

        const error = validateFile(file);

        if (error) {
            setProfileFeedback({ type: "error", text: error });
            return;
        }

        if (profilePreview) {
            URL.revokeObjectURL(profilePreview);
        }

        setProfileFile(file);
        setProfilePreview(URL.createObjectURL(file));
        setProfileFeedback(null);
    };

    const handleProfileUpload = async () => {
        if (!profileFile) {
            return;
        }

        setProfileBusy(true);
        setProfileProgress(0);
        setProfileFeedback(null);

        try {
            const formData = new FormData();
            formData.append("profilePhoto", profileFile);

            await uploadWithProgress(
                `${API_BASE_URL}/api/school/profile/photo`,
                formData,
                setProfileProgress
            );

            dispatch(api.util.invalidateTags(["School"]));
            setProfileFeedback({
                type: "success",
                text: "School profile photo updated.",
            });
            resetProfileFile();
        } catch (error) {
            setProfileFeedback({
                type: "error",
                text:
                    error instanceof Error
                        ? error.message
                        : "Upload failed.",
            });
        } finally {
            setProfileBusy(false);
        }
    };

    const handleGalleryFilesChange = (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const selected = Array.from(event.target.files ?? []);
        event.target.value = "";

        if (selected.length === 0) {
            return;
        }

        const accepted: PreviewFile[] = [];
        const rejected: SkippedGalleryUpload[] = [];

        selected.forEach((file) => {
            const error = validateFile(file);

            if (error) {
                rejected.push({
                    originalName: file.name,
                    reason: error,
                });
                return;
            }

            accepted.push({
                file,
                preview: URL.createObjectURL(file),
            });
        });

        setGalleryFiles((previous) => [...previous, ...accepted]);
        setSkipped(rejected);
        setGalleryFeedback(null);
    };

    const removeGalleryFile = (index: number) => {
        setGalleryFiles((previous) => {
            const next = [...previous];
            const [removed] = next.splice(index, 1);

            if (removed) {
                URL.revokeObjectURL(removed.preview);
            }

            return next;
        });
    };

    const handleGalleryUpload = async () => {
        if (galleryFiles.length === 0) {
            return;
        }

        setGalleryBusy(true);
        setGalleryProgress(0);
        setGalleryFeedback(null);
        setSkipped([]);

        try {
            const formData = new FormData();
            formData.append("category", category);
            galleryFiles.forEach((item) =>
                formData.append("images", item.file)
            );

            const result = (await uploadWithProgress(
                `${API_BASE_URL}/api/school/gallery`,
                formData,
                setGalleryProgress
            )) as { data?: { skipped?: SkippedGalleryUpload[] } };

            dispatch(api.util.invalidateTags(["SchoolGallery"]));
            setSkipped(result.data?.skipped ?? []);
            setGalleryFeedback({
                type: "success",
                text: "Gallery images uploaded.",
            });
            resetGalleryFiles();
        } catch (error) {
            setGalleryFeedback({
                type: "error",
                text:
                    error instanceof Error
                        ? error.message
                        : "Upload failed.",
            });
        } finally {
            setGalleryBusy(false);
        }
    };

    const handleDelete = async (image: SchoolGalleryImage) => {
        setDeletingId(image.id);
        setDeleteError(null);

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/school/gallery/${image.id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${
                            localStorage.getItem("accessToken") ?? ""
                        }`,
                    },
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to delete image."
                );
            }

            dispatch(api.util.invalidateTags(["SchoolGallery"]));
        } catch (error) {
            setDeleteError(
                error instanceof Error
                    ? error.message
                    : "Failed to delete image."
            );
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-h-[90vh] max-w-3xl gap-5 overflow-y-auto sm:max-w-3xl"
                aria-describedby={undefined}
            >
                <DialogTitle>Manage school photos</DialogTitle>

                {/* Profile photo */}
                <section className="space-y-3 rounded-xl border border-border p-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">
                            School profile photo
                        </h3>
                        <Badge
                            variant={
                                profile?.hasProfileImage
                                    ? "default"
                                    : "secondary"
                            }
                        >
                            {profile?.hasProfileImage
                                ? "Uploaded"
                                : "Not uploaded"}
                        </Badge>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="size-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-foreground/10">
                            {profilePreview ||
                            profile?.profileImageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={
                                        profilePreview ??
                                        profile?.profileImageUrl ??
                                        ""
                                    }
                                    alt="School profile preview"
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <span className="flex h-full w-full items-center justify-center text-slate-400">
                                    <ImagePlus className="size-6" />
                                </span>
                            )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                            <input
                                type="file"
                                accept={SCHOOL_IMAGE_ACCEPT}
                                onChange={handleProfileFileChange}
                                disabled={profileBusy}
                                className="block w-full cursor-pointer rounded-xl border border-dashed border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-primary-foreground hover:file:bg-primary/80"
                            />
                            <p className="text-[11px] text-muted-foreground">
                                JPG, PNG or WEBP · up to 5 MB. Replaces
                                the current photo.
                            </p>
                        </div>
                    </div>

                    {profileBusy && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{
                                    width: `${profileProgress}%`,
                                }}
                            />
                        </div>
                    )}

                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            onClick={handleProfileUpload}
                            disabled={!profileFile || profileBusy}
                        >
                            {profileBusy ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Upload className="size-4" />
                            )}
                            {profile?.hasProfileImage
                                ? "Replace photo"
                                : "Upload photo"}
                        </Button>
                        {profileFile && !profileBusy && (
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={resetProfileFile}
                            >
                                Clear
                            </Button>
                        )}
                    </div>

                    {profileFeedback && (
                        <FeedbackLine feedback={profileFeedback} />
                    )}
                </section>

                {/* Gallery upload */}
                <section className="space-y-3 rounded-xl border border-border p-4">
                    <h3 className="text-sm font-semibold">
                        Add gallery images
                    </h3>

                    <div className="space-y-2">
                        <Label>Category</Label>
                        <Select
                            value={category}
                            onValueChange={(value) =>
                                setCategory(
                                    value as SchoolGalleryCategory
                                )
                            }
                        >
                            <SelectTrigger className="w-full sm:w-72">
                                <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                            <SelectContent>
                                {SCHOOL_GALLERY_CATEGORIES.map(
                                    (value) => (
                                        <SelectItem
                                            key={value}
                                            value={value}
                                        >
                                            {
                                                SCHOOL_GALLERY_CATEGORY_LABELS[
                                                    value
                                                ]
                                            }
                                        </SelectItem>
                                    )
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center">
                        <ImagePlus className="size-6 text-slate-400" />
                        <span className="text-xs font-medium">
                            Choose one or more images
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                            JPG, PNG or WEBP · up to 5 MB each
                        </span>
                        <input
                            type="file"
                            accept={SCHOOL_IMAGE_ACCEPT}
                            multiple
                            onChange={handleGalleryFilesChange}
                            disabled={galleryBusy}
                            className="sr-only"
                        />
                    </label>

                    {galleryFiles.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                            {galleryFiles.map((item, index) => (
                                <div
                                    key={item.preview}
                                    className="group relative aspect-square overflow-hidden rounded-lg ring-1 ring-foreground/10"
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={item.preview}
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            removeGalleryFile(index)
                                        }
                                        disabled={galleryBusy}
                                        className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition group-hover:bg-slate-900/50 group-hover:opacity-100"
                                        aria-label="Remove image"
                                    >
                                        <Trash2 className="size-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {galleryBusy && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{
                                    width: `${galleryProgress}%`,
                                }}
                            />
                        </div>
                    )}

                    <Button
                        size="sm"
                        onClick={handleGalleryUpload}
                        disabled={
                            galleryFiles.length === 0 || galleryBusy
                        }
                    >
                        {galleryBusy ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <Upload className="size-4" />
                        )}
                        Upload{" "}
                        {galleryFiles.length > 0
                            ? `(${galleryFiles.length})`
                            : ""}
                    </Button>

                    {galleryFeedback && (
                        <FeedbackLine feedback={galleryFeedback} />
                    )}

                    {skipped.length > 0 && (
                        <ul className="space-y-1 rounded-lg bg-amber-50 p-3 text-[11px] text-amber-700">
                            {skipped.map((item, index) => (
                                <li key={`${item.originalName}-${index}`}>
                                    <span className="font-medium">
                                        {item.originalName}
                                    </span>
                                    : {item.reason}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {/* Existing images */}
                <section className="space-y-3 rounded-xl border border-border p-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">
                            Existing images
                        </h3>
                        <Badge variant="secondary">
                            {currentCategoryImages.length} in{" "}
                            {SCHOOL_GALLERY_CATEGORY_LABELS[category]}
                        </Badge>
                    </div>

                    {deleteError && (
                        <FeedbackLine
                            feedback={{
                                type: "error",
                                text: deleteError,
                            }}
                        />
                    )}

                    {currentCategoryImages.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                            No images in this category yet.
                        </p>
                    ) : (
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                            {currentCategoryImages.map((image) => (
                                <div
                                    key={image.id}
                                    className="group relative aspect-square overflow-hidden rounded-lg ring-1 ring-foreground/10"
                                >
                                    {image.url ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={image.url}
                                            alt=""
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <span className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
                                            <ImagePlus className="size-5" />
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDelete(image)
                                        }
                                        disabled={deletingId === image.id}
                                        className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition group-hover:bg-slate-900/50 group-hover:opacity-100"
                                        aria-label="Delete image"
                                    >
                                        {deletingId === image.id ? (
                                            <Loader2 className="size-4 animate-spin" />
                                        ) : (
                                            <Trash2 className="size-4" />
                                        )}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <div className="flex justify-end">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenChange(false)}
                        disabled={profileBusy || galleryBusy}
                    >
                        <RefreshCw className="size-4" />
                        Done
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function FeedbackLine({ feedback }: { feedback: Feedback }) {
    if (!feedback) {
        return null;
    }

    const isSuccess = feedback.type === "success";

    return (
        <p
            className={
                isSuccess
                    ? "inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600"
                    : "inline-flex items-center gap-1.5 text-xs font-medium text-rose-600"
            }
        >
            {isSuccess ? (
                <CheckCircle2 className="size-3.5" />
            ) : (
                <AlertCircle className="size-3.5" />
            )}
            {feedback.text}
        </p>
    );
}
