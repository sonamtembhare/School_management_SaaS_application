"use client";

import { useState } from "react";
import { ImageOff, Images, Maximize2, Settings2 } from "lucide-react";

import type {
    SchoolGalleryData,
    SchoolGalleryImage,
} from "@/lib/school";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function SchoolGallery({
    gallery,
    isLoading,
    isAdmin,
    onManage,
}: {
    gallery?: SchoolGalleryData;
    isLoading?: boolean;
    isAdmin?: boolean;
    onManage?: () => void;
}) {
    const [active, setActive] = useState<{
        image: SchoolGalleryImage;
        label: string;
    } | null>(null);

    const categories = gallery?.categories ?? [];

    return (
        <Card aria-label="School photo gallery">
            <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Images className="size-4 text-primary" />
                            School photo gallery
                        </CardTitle>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Campus photos organised by category.
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Representative campus images — illustrative,
                            not actual photographs of this school.
                        </p>
                    </div>

                    {isAdmin && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onManage}
                        >
                            <Settings2 className="size-4" />
                            Manage photos
                        </Button>
                    )}
                </div>
            </CardHeader>

            <CardContent className="space-y-8">
                {isLoading ? (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, index) => (
                            <div
                                key={index}
                                className="aspect-square animate-pulse rounded-xl bg-slate-200"
                            />
                        ))}
                    </div>
                ) : (
                    categories.map((group) => (
                        <div key={group.category}>
                            <div className="mb-3 flex items-center gap-2">
                                <h3 className="text-sm font-semibold text-slate-700">
                                    {group.label}
                                </h3>
                                <Badge variant="secondary">
                                    {group.count}{" "}
                                    {group.count === 1
                                        ? "image"
                                        : "images"}
                                </Badge>
                            </div>

                            {group.count === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
                                    <ImageOff className="size-6 text-slate-400" />
                                    <p className="text-xs text-muted-foreground">
                                        No images in this category yet.
                                        {isAdmin
                                            ? " Use “Manage photos” to add some."
                                            : ""}
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                                    {group.images.map((image) => (
                                        <button
                                            key={image.id}
                                            type="button"
                                            onClick={() =>
                                                setActive({
                                                    image,
                                                    label: group.label,
                                                })
                                            }
                                            className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100 ring-1 ring-foreground/10 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            aria-label={`View image in ${group.label}`}
                                        >
                                            {image.url ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={image.url}
                                                    alt=""
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                                                />
                                            ) : (
                                                <span className="flex h-full w-full items-center justify-center text-slate-400">
                                                    <ImageOff className="size-6" />
                                                </span>
                                            )}
                                            <span
                                                className={cn(
                                                    "absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition group-hover:bg-slate-900/40 group-hover:opacity-100"
                                                )}
                                            >
                                                <Maximize2 className="size-5" />
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </CardContent>

            <Dialog
                open={Boolean(active)}
                onOpenChange={(open) => {
                    if (!open) {
                        setActive(null);
                    }
                }}
            >
                <DialogContent className="max-w-4xl gap-3 p-3 sm:max-w-4xl">
                    <DialogTitle className="px-1 text-sm font-medium">
                        {active?.label ?? "Image preview"}
                    </DialogTitle>
                    {active?.image.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={active.image.url}
                            alt=""
                            className="max-h-[75vh] w-full rounded-xl bg-slate-100 object-contain"
                        />
                    ) : (
                        <div className="flex min-h-64 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                            <ImageOff className="size-8" />
                        </div>
                    )}
                    {active?.image.originalName && (
                        <p className="truncate px-1 text-xs text-muted-foreground">
                            {active.image.originalName}
                        </p>
                    )}
                </DialogContent>
            </Dialog>
        </Card>
    );
}
