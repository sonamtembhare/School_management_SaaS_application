"use client";

import {
    ImageOff,
    Mail,
    MapPin,
    Phone,
    School,
} from "lucide-react";

import type { SchoolProfile } from "@/lib/school";

export function SchoolProfileHero({
    profile,
    isLoading,
}: {
    profile?: SchoolProfile | null;
    isLoading?: boolean;
}) {
    const location = [profile?.city, profile?.state]
        .filter(Boolean)
        .join(", ");

    const schoolName = profile?.schoolName?.trim() || "School";

    return (
        <section
            aria-label="School profile"
            className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10"
        >
            <div className="flex flex-col sm:flex-row">
                <div className="relative min-h-52 w-full shrink-0 bg-slate-100 sm:w-72 lg:w-80">
                    {isLoading ? (
                        <div className="h-full min-h-52 w-full animate-pulse bg-slate-200" />
                    ) : profile?.profileImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={profile.profileImageUrl}
                            alt={`${schoolName} campus`}
                            className="h-full min-h-52 w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full min-h-52 w-full flex-col items-center justify-center gap-2 text-slate-400">
                            <ImageOff className="size-8" />
                            <span className="text-xs font-medium">
                                No school photo uploaded
                            </span>
                        </div>
                    )}
                </div>

                <div className="flex flex-1 flex-col justify-center gap-4 p-6">
                    <div className="flex items-start gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <School className="size-6" />
                        </span>
                        <div className="min-w-0">
                            {isLoading ? (
                                <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
                            ) : (
                                <h1 className="truncate text-2xl font-bold tracking-tight text-slate-800">
                                    {schoolName}
                                </h1>
                            )}
                            <p className="mt-0.5 text-sm text-slate-500">
                                School profile &amp; campus gallery
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                        {location && (
                            <span className="inline-flex items-center gap-1.5">
                                <MapPin className="size-4 text-slate-400" />
                                {location}
                            </span>
                        )}
                        {profile?.email && (
                            <span className="inline-flex items-center gap-1.5">
                                <Mail className="size-4 text-slate-400" />
                                {profile.email}
                            </span>
                        )}
                        {profile?.phone && (
                            <span className="inline-flex items-center gap-1.5">
                                <Phone className="size-4 text-slate-400" />
                                {profile.phone}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
