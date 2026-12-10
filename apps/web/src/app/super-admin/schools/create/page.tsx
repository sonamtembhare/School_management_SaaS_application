
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Loader2 } from "lucide-react";

import {
    useCreateSchoolMutation,
    type CreateSchoolPayload,
} from "@/lib/api";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CreateSchoolFormData = {
    schoolName: string;
    schoolSlug: string;
    email: string;
    adminPassword: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
};

const initialFormData: CreateSchoolFormData = {
    schoolName: "",
    schoolSlug: "",
    email: "",
    adminPassword: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
};

export default function CreateSchoolPage() {
    const router = useRouter();

    const [createSchool, { isLoading }] = useCreateSchoolMutation();

    const [formData, setFormData] =
        useState<CreateSchoolFormData>(initialFormData);
    const [formError, setFormError] = useState("");

    const handleFieldChange = (
        field: keyof CreateSchoolFormData,
        value: string
    ) => {
        setFormData((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (isLoading) return;

        setFormError("");

        const schoolName = formData.schoolName.trim();
        const schoolSlug = formData.schoolSlug.trim().toLowerCase();
        const email = formData.email.trim().toLowerCase();
        const phone = formData.phone.trim();
        const address = formData.address.trim();
        const city = formData.city.trim();
        const state = formData.state.trim();
        const pincode = formData.pincode.trim();

        if (!schoolName || !schoolSlug || !email || !formData.adminPassword) {
            setFormError(
                "School name, slug, admin email, and admin password are required."
            );
            return;
        }

        if (formData.adminPassword.length < 8) {
            setFormError("Admin password must be at least 8 characters.");
            return;
        }

        const payload: CreateSchoolPayload = {
            schoolName,
            schoolSlug,
            email,
            adminPassword: formData.adminPassword,
            ...(phone ? { phone } : {}),
            ...(address ? { address } : {}),
            ...(city ? { city } : {}),
            ...(state ? { state } : {}),
            ...(pincode ? { pincode } : {}),
        };

        try {
            await createSchool(payload).unwrap();
            router.push("/super-admin/schools");
        } catch (error) {
            const message =
                typeof error === "object" &&
                    error !== null &&
                    "data" in error &&
                    typeof error.data === "object" &&
                    error.data !== null &&
                    "message" in error.data
                    ? String(error.data.message)
                    : "Failed to create the school. Please try again.";

            setFormError(message);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-4xl space-y-6">
                <Button
                    variant="outline"
                    onClick={() => router.push("/super-admin/schools")}
                >
                    <ArrowLeft className="mr-2 size-4" />
                    Back to Schools
                </Button>

                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-800">
                        Register New School
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Create a school account and its first administrator.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>School Information</CardTitle>
                        <CardDescription>
                            Fields marked with{" "}
                            <span className="text-red-600">*</span> are
                            required.
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="schoolName">
                                        School Name{" "}
                                        <span className="text-red-600">*</span>
                                    </Label>
                                    <Input
                                        id="schoolName"
                                        required
                                        placeholder="e.g. Green Valley Public School"
                                        value={formData.schoolName}
                                        onChange={(event) =>
                                            handleFieldChange(
                                                "schoolName",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="schoolSlug">
                                        Slug{" "}
                                        <span className="text-red-600">*</span>
                                    </Label>
                                    <Input
                                        id="schoolSlug"
                                        required
                                        placeholder="e.g. green-valley"
                                        value={formData.schoolSlug}
                                        onChange={(event) =>
                                            handleFieldChange(
                                                "schoolSlug",
                                                event.target.value
                                            )
                                        }
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Used in the school URL. Lowercase
                                        letters, numbers, and hyphens.
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="email">
                                        Admin Email{" "}
                                        <span className="text-red-600">*</span>
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        required
                                        placeholder="admin@school.edu"
                                        value={formData.email}
                                        onChange={(event) =>
                                            handleFieldChange(
                                                "email",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="adminPassword">
                                        Admin Password{" "}
                                        <span className="text-red-600">*</span>
                                    </Label>
                                    <Input
                                        id="adminPassword"
                                        type="password"
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        placeholder="At least 8 characters"
                                        value={formData.adminPassword}
                                        onChange={(event) =>
                                            handleFieldChange(
                                                "adminPassword",
                                                event.target.value
                                            )
                                        }
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Must be at least 8 characters.
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="phone">Phone</Label>
                                    <Input
                                        id="phone"
                                        type="tel"
                                        placeholder="Optional"
                                        value={formData.phone}
                                        onChange={(event) =>
                                            handleFieldChange(
                                                "phone",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div className="space-y-2 sm:col-span-2">
                                    <Label htmlFor="address">Address</Label>
                                    <Input
                                        id="address"
                                        placeholder="Optional"
                                        value={formData.address}
                                        onChange={(event) =>
                                            handleFieldChange(
                                                "address",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="city">City</Label>
                                    <Input
                                        id="city"
                                        placeholder="Optional"
                                        value={formData.city}
                                        onChange={(event) =>
                                            handleFieldChange(
                                                "city",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="state">State</Label>
                                    <Input
                                        id="state"
                                        placeholder="Optional"
                                        value={formData.state}
                                        onChange={(event) =>
                                            handleFieldChange(
                                                "state",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="pincode">Pincode</Label>
                                    <Input
                                        id="pincode"
                                        inputMode="numeric"
                                        placeholder="Optional"
                                        value={formData.pincode}
                                        onChange={(event) =>
                                            handleFieldChange(
                                                "pincode",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>
                            </div>

                            {formError && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                >
                                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                                    <span>{formError}</span>
                                </div>
                            )}

                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isLoading}
                                    onClick={() =>
                                        router.push("/super-admin/schools")
                                    }
                                >
                                    Cancel
                                </Button>

                                <Button type="submit" disabled={isLoading}>
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="mr-2 size-4 animate-spin" />
                                            Creating...
                                        </>
                                    ) : (
                                        "Create School"
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
