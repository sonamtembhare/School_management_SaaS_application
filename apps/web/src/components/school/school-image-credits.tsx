"use client";

import { Info } from "lucide-react";

import {
    SCHOOL_GALLERY_CATEGORY_LABELS,
    SCHOOL_IMAGE_CREDITS,
} from "@/lib/school";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

export function SchoolImageCredits() {
    return (
        <Card aria-label="Image credits">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Info className="size-4 text-primary" />
                    Image credits
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                    Representative campus images — illustrative stock
                    photographs from Wikimedia Commons, not actual
                    photographs of this school.
                </p>
            </CardHeader>

            <CardContent>
                <details className="rounded-xl border border-border bg-muted/20 p-4">
                    <summary className="cursor-pointer text-sm font-medium text-foreground">
                        View sources and licenses (
                        {SCHOOL_IMAGE_CREDITS.length})
                    </summary>

                    <ul className="mt-3 space-y-2 text-xs leading-5 text-muted-foreground">
                        {SCHOOL_IMAGE_CREDITS.map((credit) => (
                            <li key={credit.sourceUrl}>
                                <span className="font-medium text-foreground">
                                    {
                                        SCHOOL_GALLERY_CATEGORY_LABELS[
                                            credit.category
                                        ]
                                    }
                                </span>{" "}
                                — {credit.title}. {credit.author}.{" "}
                                <a
                                    href={credit.licenseUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline underline-offset-2 hover:text-foreground"
                                >
                                    {credit.license}
                                </a>
                                .{" "}
                                <a
                                    href={credit.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline underline-offset-2 hover:text-foreground"
                                >
                                    Source
                                </a>
                            </li>
                        ))}
                    </ul>

                    <p className="mt-3 text-[11px] text-muted-foreground">
                        The profile hero reuses the Kovilur school
                        building photo as an illustrative cover.
                    </p>
                </details>
            </CardContent>
        </Card>
    );
}