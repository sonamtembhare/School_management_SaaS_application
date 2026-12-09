
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    AlertTriangle,
    CheckCircle,
    RefreshCw,
    Search,
    Users,
    Pencil,
    Loader2,
} from "lucide-react";

import {
    useGetSchoolsQuery,
    useUpdateSchoolMutation,
    type SchoolSummary,
} from "@/lib/api";
import { formatDate } from "@/lib/dashboard";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

type SchoolFormData = {
    schoolName: string;
    slug: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    isActive: boolean;
};

const initialFormData: SchoolFormData = {
    schoolName: "",
    slug: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    isActive: true,
};

function StatusBadge({ isActive }: { isActive: boolean }) {
    return (
        <span
            className={
                isActive
                    ? "inline-flex items-center gap-1.5 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800"
                    : "inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800"
            }
        >
            {isActive ? "Active" : "Suspended"}
        </span>
    );
}

function SchoolsSkeleton() {
    return (
        <Card>
            <CardContent className="space-y-4 p-6">
                {Array.from({ length: 6 }).map((_, index) => (
                    <div
                        key={index}
                        className="h-12 animate-pulse rounded-md bg-slate-200"
                    />
                ))}
            </CardContent>
        </Card>
    );
}

export default function SchoolsPage() {
    const router = useRouter();

    const {
        data: schoolsData,
        isLoading,
        isError,
        error,
        refetch,
    } = useGetSchoolsQuery();

    const [updateSchool, { isLoading: isUpdating }] =
        useUpdateSchoolMutation();

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedSchool, setSelectedSchool] =
        useState<SchoolSummary | null>(null);

    const [formData, setFormData] =
        useState<SchoolFormData>(initialFormData);

    const [saveError, setSaveError] = useState("");

    const schools = Array.isArray(schoolsData) ? schoolsData : [];

    const filteredSchools = schools.filter((school) => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
            school.schoolName.toLowerCase().includes(search) ||
            school.slug.toLowerCase().includes(search) ||
            school.email.toLowerCase().includes(search);

        const matchesStatus =
            statusFilter === "all"
                ? true
                : school.isActive === (statusFilter === "active");

        return matchesSearch && matchesStatus;
    });

    const handleViewDetails = (schoolId: string) => {
        router.push(`/super-admin/schools/${schoolId}`);
    };

    const handleEdit = (school: SchoolSummary) => {
        setSelectedSchool(school);

        setFormData({
            schoolName: school.schoolName ?? "",
            slug: school.slug ?? "",
            email: school.email ?? "",
            phone: school.phone ?? "",
            address: school.address ?? "",
            city: school.city ?? "",
            state: school.state ?? "",
            pincode: school.pincode ?? "",
            isActive: school.isActive,
        });

        setSaveError("");
        setDialogOpen(true);
    };

    const handleFieldChange = (
        field: keyof SchoolFormData,
        value: string | boolean
    ) => {
        setFormData((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!selectedSchool) return;

        setSaveError("");

        try {
            await updateSchool({
                id: selectedSchool.id,
                body: {
                    schoolName: formData.schoolName.trim(),
                    slug: formData.slug.trim().toLowerCase(),
                    email: formData.email.trim().toLowerCase(),
                    phone: formData.phone.trim(),
                    address: formData.address.trim(),
                    city: formData.city.trim(),
                    state: formData.state.trim(),
                    pincode: formData.pincode.trim(),
                    isActive: formData.isActive,
                },
            }).unwrap();

            setDialogOpen(false);
            setSelectedSchool(null);
        } catch (err) {
            const message =
                typeof err === "object" &&
                    err !== null &&
                    "data" in err &&
                    typeof err.data === "object" &&
                    err.data !== null &&
                    "message" in err.data
                    ? String(err.data.message)
                    : "Failed to update school. Please try again.";

            setSaveError(message);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen space-y-6 p-4 sm:p-6 lg:p-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-800">
                        Schools Management
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage and monitor registered schools.
                    </p>
                </div>
                <SchoolsSkeleton />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="min-h-screen p-4 sm:p-6 lg:p-8">
                <Card className="mx-auto max-w-2xl">
                    <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
                        <AlertTriangle className="size-8 text-red-500" />
                        <div>
                            <h2 className="text-xl font-semibold text-slate-900">
                                Error loading schools
                            </h2>
                            <p className="mt-2 text-sm text-slate-500">
                                {error && "message" in error
                                    ? String(error.message)
                                    : "Failed to load schools. Please try again."}
                            </p>
                        </div>
                        <Button onClick={() => void refetch()}>
                            <RefreshCw className="mr-2 size-4" />
                            Retry
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-800">
                        Schools Management
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage and monitor all registered schools.
                    </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search by school name, slug or email..."
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(event.target.value)
                            }
                            className="pl-9"
                        />
                    </div>

                    <Select
                        value={statusFilter}
                        onValueChange={setStatusFilter}
                    >
                        <SelectTrigger className="w-full sm:w-44">
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="suspended">
                                Suspended
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Schools List</CardTitle>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void refetch()}
                        >
                            <RefreshCw className="mr-2 size-4" />
                            Refresh
                        </Button>
                    </CardHeader>

                    <CardContent>
                        <div className="mb-4 text-sm text-muted-foreground">
                            Showing {filteredSchools.length} of{" "}
                            {schools.length} schools
                        </div>

                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>School Name</TableHead>
                                        <TableHead>Slug</TableHead>
                                        <TableHead>Admin Email</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Created</TableHead>
                                        <TableHead className="text-right">
                                            Actions
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>

                                <TableBody>
                                    {filteredSchools.map((school) => (
                                        <TableRow key={school.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <Users className="size-4 shrink-0 text-slate-500" />
                                                    <span className="font-medium text-slate-900">
                                                        {school.schoolName}
                                                    </span>
                                                </div>
                                            </TableCell>

                                            <TableCell>{school.slug}</TableCell>

                                            <TableCell>{school.email}</TableCell>

                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {school.isActive ? (
                                                        <CheckCircle className="size-4 text-green-500" />
                                                    ) : (
                                                        <AlertTriangle className="size-4 text-red-500" />
                                                    )}
                                                    <StatusBadge
                                                        isActive={school.isActive}
                                                    />
                                                </div>
                                            </TableCell>

                                            <TableCell>
                                                {school.createdAt
                                                    ? formatDate(school.createdAt)
                                                    : "N/A"}
                                            </TableCell>

                                            <TableCell>
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleEdit(school)
                                                        }
                                                    >
                                                        <Pencil className="mr-2 size-4" />
                                                        Edit
                                                    </Button>

                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleViewDetails(
                                                                school.id
                                                            )
                                                        }
                                                    >
                                                        View Details
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}

                                    {filteredSchools.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={6}
                                                className="h-32 text-center"
                                            >
                                                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                                    <Search className="size-6" />
                                                    <p>
                                                        {schools.length === 0
                                                            ? "No schools registered yet."
                                                            : "No schools match your search."}
                                                    </p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Dialog
                open={dialogOpen}
                onOpenChange={(open) => {
                    if (!isUpdating) {
                        setDialogOpen(open);
                    }
                }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Edit School</DialogTitle>
                        <DialogDescription>
                            Update school information and account status.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSave} className="space-y-5">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="schoolName">
                                    School Name
                                </Label>
                                <Input
                                    id="schoolName"
                                    required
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
                                <Label htmlFor="slug">Slug</Label>
                                <Input
                                    id="slug"
                                    required
                                    value={formData.slug}
                                    onChange={(event) =>
                                        handleFieldChange(
                                            "slug",
                                            event.target.value
                                        )
                                    }
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email">Admin Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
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
                                <Label htmlFor="phone">Phone</Label>
                                <Input
                                    id="phone"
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
                                    value={formData.pincode}
                                    onChange={(event) =>
                                        handleFieldChange(
                                            "pincode",
                                            event.target.value
                                        )
                                    }
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>School Status</Label>
                                <Select
                                    value={
                                        formData.isActive
                                            ? "active"
                                            : "suspended"
                                    }
                                    onValueChange={(value) =>
                                        handleFieldChange(
                                            "isActive",
                                            value === "active"
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">
                                            Active
                                        </SelectItem>
                                        <SelectItem value="suspended">
                                            Suspended
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {saveError && (
                            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                {saveError}
                            </div>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isUpdating}
                                onClick={() => setDialogOpen(false)}
                            >
                                Cancel
                            </Button>

                            <Button type="submit" disabled={isUpdating}>
                                {isUpdating ? (
                                    <>
                                        <Loader2 className="mr-2 size-4 animate-spin" />
                                        Saving...
                                    </>
                                ) : (
                                    "Save Changes"
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
