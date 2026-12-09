
"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Building2, Mail, Phone, MapPin, RefreshCw } from "lucide-react";

import { useGetSchoolByIdQuery } from "@/lib/api";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

export default function SchoolDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const schoolId = params.id as string;

    const {
        data: school,
        isLoading,
        isError,
        error,
        refetch,
    } = useGetSchoolByIdQuery(schoolId);

    if (isLoading) {
        return (
            <div className="p-8">
                <div className="h-40 animate-pulse rounded-lg bg-slate-200" />
            </div>
        );
    }

    if (isError || !school) {
        return (
            <div className="p-8">
                <Card>
                    <CardContent className="space-y-4 py-10 text-center">
                        <h2 className="text-xl font-semibold">
                            Failed to load school details
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {error && "message" in error
                                ? String(error.message)
                                : "School details could not be loaded."}
                        </p>
                        <div className="flex justify-center gap-2">
                            <Button variant="outline" onClick={() => router.back()}>
                                Go Back
                            </Button>
                            <Button onClick={() => void refetch()}>
                                <RefreshCw className="mr-2 size-4" />
                                Retry
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen space-y-6 bg-slate-50 p-4 sm:p-6 lg:p-8">
            <Button
                variant="outline"
                onClick={() => router.push("/super-admin/schools")}
            >
                <ArrowLeft className="mr-2 size-4" />
                Back to Schools
            </Button>

            <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-800">
                    School Details
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                    View registered school information.
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Building2 className="size-5" />
                        {school.schoolName}
                    </CardTitle>
                </CardHeader>

                <CardContent className="grid gap-6 sm:grid-cols-2">
                    <div>
                        <p className="text-sm text-muted-foreground">School Name</p>
                        <p className="font-medium">{school.schoolName}</p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">Slug</p>
                        <p className="font-medium">{school.slug}</p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">Email</p>
                        <p className="flex items-center gap-2 font-medium">
                            <Mail className="size-4" />
                            {school.email}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">Phone</p>
                        <p className="flex items-center gap-2 font-medium">
                            <Phone className="size-4" />
                            {school.phone || "N/A"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">Address</p>
                        <p className="flex items-center gap-2 font-medium">
                            <MapPin className="size-4" />
                            {school.address || "N/A"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">City</p>
                        <p className="font-medium">{school.city || "N/A"}</p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">State</p>
                        <p className="font-medium">{school.state || "N/A"}</p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">Pincode</p>
                        <p className="font-medium">{school.pincode || "N/A"}</p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">Status</p>
                        <span
                            className={
                                school.isActive
                                    ? "inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800"
                                    : "inline-flex rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-800"
                            }
                        >
                            {school.isActive ? "Active" : "Suspended"}
                        </span>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">Created At</p>
                        <p className="font-medium">
                            {new Date(school.createdAt).toLocaleDateString("en-IN")}
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
