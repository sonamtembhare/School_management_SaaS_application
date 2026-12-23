"use client";

import { Mail, Phone, School } from "lucide-react";

import type { SchoolProfile } from "@/lib/school";

export function SchoolProfileHero({
    profile,
    isLoading,
}: {
    profile?: SchoolProfile | null;
    isLoading?: boolean;
}) {
    const schoolName = profile?.schoolName?.trim() || "School";

    return (
        <section
            aria-label="School profile"
            className="relative overflow-hidden rounded-2xl bg-slate-900 shadow-sm ring-1 ring-foreground/10"
        >
            {isLoading ? (
                <div className="min-h-[17rem] w-full animate-pulse bg-slate-200 sm:min-h-[19rem] lg:min-h-[22rem]" />
            ) : (
                <>
                    {profile?.profileImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={profile.profileImageUrl}
                            alt={`${schoolName} campus`}
                            className="absolute inset-0 h-full w-full object-cover"
                        />
                    ) : (
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900"
                        />
                    )}

                    {/* Dark gradient overlay for text readability */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/10"
                    />

                    <div className="relative flex min-h-[17rem] flex-col justify-end p-5 sm:min-h-[19rem] sm:p-8 lg:min-h-[22rem] lg:p-10">
                        <div className="max-w-2xl">
                            <div className="flex items-center gap-2 text-white/80">
                                <School className="size-4" />
                                <span className="text-[11px] font-medium uppercase tracking-wider">
                                    School profile
                                </span>
                            </div>

                            <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-white drop-shadow-sm sm:text-3xl lg:text-4xl">
                                {schoolName}
                            </h1>

                            <div className="mt-3 flex flex-col gap-1.5 text-sm text-white/90 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
                                {profile?.email && (
                                    <a
                                        href={`mailto:${profile.email}`}
                                        className="inline-flex min-w-0 items-center gap-2 transition-colors hover:text-white"
                                    >
                                        <Mail className="size-4 shrink-0 text-white/70" />
                                        <span className="truncate">
                                            {profile.email}
                                        </span>
                                    </a>
                                )}

                                {profile?.phone && (
                                    <a
                                        href={`tel:${profile.phone}`}
                                        className="inline-flex items-center gap-2 transition-colors hover:text-white"
                                    >
                                        <Phone className="size-4 shrink-0 text-white/70" />
                                        <span>{profile.phone}</span>
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}