
"use client";

import { useState } from "react";
import {
    Users,
    UserCheck,
    UserX,
    UserPlus,
    Search,
    Plus,
    Pencil,
    Eye,
    GraduationCap,
    X,
    Loader2,
    CalendarDays,
    Mail,
    Phone,
    MapPin,
    Hash,
    VenusAndMars,
    Upload,
    ExternalLink,
} from "lucide-react";
import { Trash2 } from "lucide-react";
import {
    useGetStudentsQuery,
    useCreateStudentMutation,
    useUpdateStudentMutation,
    useDeleteStudentMutation,
    useGetClassesQuery,
    useGetSectionsQuery,
} from "@/lib/api";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

export default function StudentsPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState<any>(null);
    const [editingStudent, setEditingStudent] = useState<any>(null);
    const [deleteStudent, { isLoading: isDeleting }] =
        useDeleteStudentMutation();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [documentFiles, setDocumentFiles] = useState<{
        aadhaarDocument?: File;
        birthCertificate?: File;
        studentPhoto?: File;
    }>({});
    const [isUploadingDocuments, setIsUploadingDocuments] = useState(false);
    const [documentMessage, setDocumentMessage] = useState("");

    const initialForm = {
        admissionNumber: "",
        firstName: "",
        lastName: "",
        dateOfBirth: "",
        gender: "",
        email: "",
        phone: "",
        address: "",
        classId: "",
        sectionId: "",
    };

    const [form, setForm] = useState(initialForm);

    const { data, isLoading, error, refetch } = useGetStudentsQuery();
    const { data: classesData, isLoading: isClassesLoading } =
        useGetClassesQuery();

    const { data: sectionsData, isLoading: isSectionsLoading } =
        useGetSectionsQuery(form.classId, {
            skip: !form.classId,
        });

    const [createStudent, { isLoading: isSaving }] =
        useCreateStudentMutation();

    const [updateStudent, { isLoading: isUpdating }] =
        useUpdateStudentMutation();

    const students = Array.isArray(data?.data) ? data.data : [];
    const classes = Array.isArray(classesData?.data)
        ? classesData.data
        : [];
    const sections = Array.isArray(sectionsData?.data)
        ? sectionsData.data
        : [];

    const activeStudents = students.filter(
        (student: any) => student.isActive
    );

    const inactiveStudents = students.filter(
        (student: any) => !student.isActive
    );

    const currentMonth = new Date().toISOString().slice(0, 7);

    const newAdmissions = students.filter((student: any) =>
        student.admissionDate?.startsWith(currentMonth)
    ).length;

    const filteredStudents = students.filter((student: any) => {
        const fullName =
            `${student.firstName || ""} ${student.lastName || ""}`.toLowerCase();

        const searchText = search.toLowerCase();

        const matchesSearch =
            fullName.includes(searchText) ||
            (student.admissionNumber || "")
                .toLowerCase()
                .includes(searchText);

        const studentStatus = student.isActive
            ? "ACTIVE"
            : "INACTIVE";

        const matchesStatus =
            statusFilter === "ALL" ||
            studentStatus === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setForm((previous) => ({
            ...previous,
            [e.target.name]: e.target.value,
        }));
    };

    const resetForm = () => {
        setForm(initialForm);
        setEditingStudent(null);
    };

    const openAddModal = () => {
        resetForm();
        setIsModalOpen(true);
    };

    const handleEdit = (student: any) => {
        setEditingStudent(student);

        setForm({
            admissionNumber: student.admissionNumber || "",
            firstName: student.firstName || "",
            lastName: student.lastName || "",
            dateOfBirth: student.dateOfBirth?.split("T")[0] || "",
            gender: student.gender || "",
            email: student.email || "",
            phone: student.phone || "",
            address: student.address || "",
            classId: student.classId || "",
            sectionId: student.sectionId || "",
        });

        setIsModalOpen(true);
    };
    const handleDelete = async (student: any) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete ${student.firstName} ${student.lastName}?`
        );

        if (!confirmed) return;

        try {
            await deleteStudent(student.id).unwrap();
            alert("Student deleted successfully");
        } catch (error) {
            console.error("Delete student error:", error);
            alert("Failed to delete student");
        }
    };
    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        try {
            const payload = {
                admissionNumber: form.admissionNumber.trim(),
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                dateOfBirth: form.dateOfBirth || undefined,
                gender: form.gender,
                email: form.email.trim() || undefined,
                phone: form.phone.trim() || undefined,
                address: form.address.trim() || undefined,
                classId: form.classId,
                sectionId: form.sectionId,
                admissionDate:
                    editingStudent?.admissionDate ||
                    new Date().toISOString().split("T")[0],
            };

            if (editingStudent) {
                await updateStudent({
                    id: editingStudent.id,
                    body: payload,
                }).unwrap();
            } else {
                await createStudent(payload).unwrap();
            }

            setIsModalOpen(false);
            resetForm();
        } catch (err) {
            console.error("Save student failed:", err);
            alert("Student could not be saved. Please try again.");
        }
    };

    const stats = [
        {
            title: "Total Students",
            count: students.length,
            description: "All registered students",
            icon: Users,
            iconClass: "bg-primary/10 text-primary",
        },
        {
            title: "Active Students",
            count: activeStudents.length,
            description: "Currently enrolled",
            icon: UserCheck,
            iconClass: "bg-emerald-100 text-emerald-700",
        },
        {
            title: "New Admissions",
            count: newAdmissions,
            description: "Admissions this month",
            icon: UserPlus,
            iconClass: "bg-violet-100 text-violet-700",
        },
        {
            title: "Inactive Students",
            count: inactiveStudents.length,
            description: "Inactive records",
            icon: UserX,
            iconClass: "bg-amber-100 text-amber-700",
        },
    ];

    const isSubmitting = isSaving || isUpdating;

    const handleDocumentFileChange = (
        field: "aadhaarDocument" | "birthCertificate" | "studentPhoto",
        file?: File
    ) => {
        setDocumentFiles((previous) => ({
            ...previous,
            [field]: file,
        }));
        setDocumentMessage("");
    };

    const handleUploadDocuments = async () => {
        if (!selectedStudent?.id) return;

        const formData = new FormData();
        if (documentFiles.aadhaarDocument) {
            formData.append("aadhaarDocument", documentFiles.aadhaarDocument);
        }
        if (documentFiles.birthCertificate) {
            formData.append("birthCertificate", documentFiles.birthCertificate);
        }
        if (documentFiles.studentPhoto) {
            formData.append("studentPhoto", documentFiles.studentPhoto);
        }

        if (
            !documentFiles.aadhaarDocument &&
            !documentFiles.birthCertificate &&
            !documentFiles.studentPhoto
        ) {
            setDocumentMessage("Please select at least one document.");
            return;
        }

        const token = localStorage.getItem("accessToken");
        if (!token) {
            setDocumentMessage("Please login again. Access token is missing.");
            return;
        }

        setIsUploadingDocuments(true);
        setDocumentMessage("");

        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
            const response = await fetch(
                `${apiUrl}/api/students/${selectedStudent.id}/documents`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Document upload failed.");
            }

            setSelectedStudent((previous: any) => ({
                ...previous,
                ...result.data,
            }));
            setDocumentFiles({});
            setDocumentMessage("Student documents uploaded successfully.");
            await refetch();
        } catch (error) {
            console.error("Upload student documents error:", error);
            setDocumentMessage(
                error instanceof Error ? error.message : "Document upload failed."
            );
        } finally {
            setIsUploadingDocuments(false);
        }
    };

    const handleViewDocument = async (
        documentType: "aadhaar" | "birth-certificate" | "photo"
    ) => {
        if (!selectedStudent?.id) return;

        const newTab = window.open("about:blank", "_blank");
        const token = localStorage.getItem("accessToken");

        if (!token) {
            newTab?.close();
            setDocumentMessage("Please login again. Access token is missing.");
            return;
        }

        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
            const response = await fetch(
                `${apiUrl}/api/students/${selectedStudent.id}/documents/${documentType}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success || !result.data?.url) {
                throw new Error(result.message || "Unable to open this document.");
            }

            if (newTab) {
                newTab.location.href = result.data.url;
            } else {
                window.location.href = result.data.url;
            }
        } catch (error) {
            newTab?.close();
            console.error("View student document error:", error);
            setDocumentMessage(
                error instanceof Error ? error.message : "Unable to open this document."
            );
        }
    };



    return (
        <div className="min-h-screen space-y-6 bg-background p-4 md:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <GraduationCap className="h-7 w-7 text-primary" />
                        <h1 className="text-2xl font-bold tracking-tight">
                            Students
                        </h1>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Manage student records, admissions and student information.
                    </p>
                </div>

                <Button onClick={openAddModal} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Student
                </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((item) => {
                    const Icon = item.icon;

                    return (
                        <Card key={item.title} className="shadow-sm">
                            <CardContent className="flex items-center justify-between p-5">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                        {item.title}
                                    </p>
                                    <p className="mt-2 text-3xl font-bold tracking-tight">
                                        {item.count}
                                    </p>
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        {item.description}
                                    </p>
                                </div>

                                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.iconClass}`}>
                                    <Icon className="h-6 w-6" />
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <Card className="shadow-sm">
                <CardHeader className="flex flex-col gap-4 space-y-0 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <CardTitle>Student Directory</CardTitle>
                        <CardDescription className="mt-1">
                            View and manage all student records.
                        </CardDescription>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search students..."
                                className="pl-9 sm:w-64"
                            />
                        </div>

                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="sm:w-40">
                                <SelectValue placeholder="All Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">All Status</SelectItem>
                                <SelectItem value="ACTIVE">Active</SelectItem>
                                <SelectItem value="INACTIVE">Inactive</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>

                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Admission No.</TableHead>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Class</TableHead>
                                    <TableHead>Section</TableHead>
                                    <TableHead>Gender</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>

                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-32 text-center">
                                            <Loader2 className="mx-auto h-5 w-5 animate-spin text-primary" />
                                            <p className="mt-2 text-sm text-muted-foreground">
                                                Loading students...
                                            </p>
                                        </TableCell>
                                    </TableRow>
                                ) : error ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-32 text-center text-destructive">
                                            Unable to load students. Please login and retry.
                                        </TableCell>
                                    </TableRow>
                                ) : filteredStudents.length > 0 ? (
                                    filteredStudents.map((student: any) => (
                                        <TableRow key={student.id}>
                                            <TableCell className="font-medium">
                                                {student.admissionNumber}
                                            </TableCell>

                                            <TableCell>
                                                <div className="font-medium">
                                                    {student.firstName} {student.lastName}
                                                </div>
                                            </TableCell>

                                            <TableCell>
                                                {student.className || "-"}
                                            </TableCell>

                                            <TableCell>
                                                {student.sectionName || "-"}
                                            </TableCell>

                                            <TableCell>
                                                {student.gender || "-"}
                                            </TableCell>

                                            <TableCell>
                                                <Badge
                                                    variant={student.isActive ? "default" : "secondary"}
                                                    className={
                                                        student.isActive
                                                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                                                            : "bg-amber-100 text-amber-800 hover:bg-amber-100"
                                                    }
                                                >
                                                    {student.isActive ? "ACTIVE" : "INACTIVE"}
                                                </Badge>
                                            </TableCell>

                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleEdit(student)}
                                                    >
                                                        <Pencil className="mr-1 h-3.5 w-3.5" />
                                                        Edit
                                                    </Button>

                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setSelectedStudent(student)}
                                                    >
                                                        <Eye className="mr-1 h-3.5 w-3.5" />
                                                        View
                                                    </Button>

                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleDelete(student)}
                                                        disabled={isDeleting}
                                                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                                    >
                                                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                                                        Delete
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-64 text-center">
                                            <GraduationCap className="mx-auto h-10 w-10 text-muted-foreground/50" />
                                            <p className="mt-3 font-semibold">
                                                No students found
                                            </p>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                Student records will appear here once added.
                                            </p>
                                            <Button className="mt-4" size="sm" onClick={openAddModal}>
                                                <Plus className="mr-2 h-4 w-4" />
                                                Add your first student
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    <div className="flex flex-col gap-2 border-t px-5 py-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                        <p>
                            Showing {filteredStudents.length} of {students.length} students
                        </p>
                    </div>
                </CardContent>
            </Card>

            <Dialog
                open={!!selectedStudent}
                onOpenChange={(open) => !open && setSelectedStudent(null)}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Student Details</DialogTitle>
                        <DialogDescription>
                            Complete student information
                        </DialogDescription>
                    </DialogHeader>

                    {selectedStudent && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="mb-4 text-sm font-semibold text-primary">
                                    Personal Information
                                </h3>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Detail icon={<Users className="h-4 w-4" />} label="Full Name" value={`${selectedStudent.firstName || ""} ${selectedStudent.lastName || ""}`} />
                                    <Detail icon={<Hash className="h-4 w-4" />} label="Admission Number" value={selectedStudent.admissionNumber} />
                                    <Detail icon={<CalendarDays className="h-4 w-4" />} label="Date of Birth" value={selectedStudent.dateOfBirth?.split("T")[0]} />
                                    <Detail icon={<VenusAndMars className="h-4 w-4" />} label="Gender" value={selectedStudent.gender} />
                                    <Detail icon={<UserCheck className="h-4 w-4" />} label="Blood Group" value={selectedStudent.bloodGroup} />
                                </div>
                            </div>

                            <div className="border-t pt-5">
                                <h3 className="mb-4 text-sm font-semibold text-primary">
                                    Academic Information
                                </h3>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Detail label="Class" value={selectedStudent.className} />
                                    <Detail label="Section" value={selectedStudent.sectionName} />
                                    <Detail label="Admission Date" value={selectedStudent.admissionDate?.split("T")[0]} />
                                    <div>
                                        <p className="mb-1 text-xs text-muted-foreground">Status</p>
                                        <Badge variant={selectedStudent.isActive ? "default" : "secondary"}>
                                            {selectedStudent.isActive ? "ACTIVE" : "INACTIVE"}
                                        </Badge>
                                    </div>
                                </div>
                            </div>

                            <div className="border-t pt-5">
                                <h3 className="mb-4 text-sm font-semibold text-primary">
                                    Contact Information
                                </h3>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Detail icon={<Mail className="h-4 w-4" />} label="Email" value={selectedStudent.email} />
                                    <Detail icon={<Phone className="h-4 w-4" />} label="Phone" value={selectedStudent.phone} />
                                    <div className="sm:col-span-2">
                                        <Detail icon={<MapPin className="h-4 w-4" />} label="Address" value={selectedStudent.address} />
                                    </div>
                                </div>
                            </div>

                            <div className="border-t pt-5">
                                <h3 className="mb-4 text-sm font-semibold text-primary">
                                    Student Documents
                                </h3>

                                <div className="space-y-4">
                                    <DocumentField
                                        label="Aadhaar Card"
                                        file={documentFiles.aadhaarDocument}
                                        uploaded={Boolean(selectedStudent.aadhaarDocumentKey)}
                                        onFileChange={(file) =>
                                            handleDocumentFileChange("aadhaarDocument", file)
                                        }
                                        onView={() => handleViewDocument("aadhaar")}
                                    />
                                    <DocumentField
                                        label="Birth Certificate"
                                        file={documentFiles.birthCertificate}
                                        uploaded={Boolean(selectedStudent.birthCertificateKey)}
                                        onFileChange={(file) =>
                                            handleDocumentFileChange("birthCertificate", file)
                                        }
                                        onView={() => handleViewDocument("birth-certificate")}
                                    />
                                    <DocumentField
                                        label="Student Photo"
                                        file={documentFiles.studentPhoto}
                                        uploaded={Boolean(selectedStudent.studentPhotoKey)}
                                        onFileChange={(file) =>
                                            handleDocumentFileChange("studentPhoto", file)
                                        }
                                        onView={() => handleViewDocument("photo")}
                                    />

                                    <p className="text-xs text-muted-foreground">
                                        Supported formats: PDF, JPG and PNG. Maximum file size: 10 MB.
                                    </p>

                                    {documentMessage && (
                                        <p className="text-sm text-muted-foreground">
                                            {documentMessage}
                                        </p>
                                    )}

                                    <Button
                                        type="button"
                                        onClick={handleUploadDocuments}
                                        disabled={
                                            isUploadingDocuments ||
                                            (!documentFiles.aadhaarDocument &&
                                                !documentFiles.birthCertificate &&
                                                !documentFiles.studentPhoto)
                                        }
                                        className="w-full sm:w-auto"
                                    >
                                        {isUploadingDocuments ? (
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        ) : (
                                            <Upload className="mr-2 h-4 w-4" />
                                        )}
                                        {isUploadingDocuments
                                            ? "Uploading..."
                                            : "Upload Selected Documents"}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setSelectedStudent(null)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={isModalOpen}
                onOpenChange={(open) => {
                    setIsModalOpen(open);
                    if (!open) resetForm();
                }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editingStudent ? "Edit Student" : "Add New Student"}
                        </DialogTitle>
                        <DialogDescription>
                            {editingStudent
                                ? "Update the student information below."
                                : "Fill in the student information below."}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <h3 className="mb-4 text-sm font-semibold text-primary">
                                Academic Information
                            </h3>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label>Class *</Label>
                                    <Select
                                        value={form.classId}
                                        onValueChange={(value) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                classId: value,
                                                sectionId: "",
                                            }))
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder={isClassesLoading ? "Loading classes..." : "Select class"} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {classes.map((item: any) => (
                                                <SelectItem key={item.id} value={item.id}>
                                                    {item.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label>Section *</Label>
                                    <Select
                                        value={form.sectionId}
                                        onValueChange={(value) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                sectionId: value,
                                            }))
                                        }
                                        disabled={!form.classId || isSectionsLoading}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder={!form.classId ? "Select class first" : isSectionsLoading ? "Loading sections..." : "Select section"} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {sections.map((item: any) => (
                                                <SelectItem key={item.id} value={item.id}>
                                                    {item.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        <div className="border-t pt-5">
                            <h3 className="mb-4 text-sm font-semibold text-primary">
                                Personal Information
                            </h3>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField label="Admission Number *">
                                    <Input name="admissionNumber" value={form.admissionNumber} onChange={handleChange} placeholder="Enter admission number" required />
                                </FormField>

                                <FormField label="First Name *">
                                    <Input name="firstName" value={form.firstName} onChange={handleChange} placeholder="Enter first name" minLength={2} required />
                                </FormField>

                                <FormField label="Last Name *">
                                    <Input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Enter last name" required />
                                </FormField>

                                <FormField label="Date of Birth">
                                    <Input name="dateOfBirth" value={form.dateOfBirth} onChange={handleChange} type="date" />
                                </FormField>

                                <FormField label="Gender *">
                                    <Select
                                        value={form.gender}
                                        onValueChange={(value) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                gender: value,
                                            }))
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select gender" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="MALE">Male</SelectItem>
                                            <SelectItem value="FEMALE">Female</SelectItem>
                                            <SelectItem value="OTHER">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </FormField>
                            </div>
                        </div>

                        <div className="border-t pt-5">
                            <h3 className="mb-4 text-sm font-semibold text-primary">
                                Contact Information
                            </h3>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField label="Phone">
                                    <Input name="phone" value={form.phone} onChange={handleChange} type="tel" placeholder="Enter phone number" />
                                </FormField>

                                <FormField label="Email">
                                    <Input name="email" value={form.email} onChange={handleChange} type="email" placeholder="Enter email address" />
                                </FormField>

                                <div className="space-y-2 sm:col-span-2">
                                    <Label>Address</Label>
                                    <Textarea name="address" value={form.address} onChange={handleChange} rows={3} placeholder="Enter complete address" />
                                </div>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setIsModalOpen(false);
                                    resetForm();
                                }}
                            >
                                Cancel
                            </Button>

                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {isSubmitting ? "Saving..." : editingStudent ? "Update Student" : "Save Student"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );

}

function DocumentField({
    label,
    file,
    uploaded,
    onFileChange,
    onView,
}: {
    label: string;
    file?: File;
    uploaded: boolean;
    onFileChange: (file?: File) => void;
    onView: () => void;
}) {
    return (
        <div className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{label}</p>
                    <Badge variant={uploaded ? "default" : "secondary"}>
                        {uploaded ? "Uploaded" : "Not uploaded"}
                    </Badge>
                </div>
                <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={(event) => onFileChange(event.target.files?.[0])}
                    className="cursor-pointer"
                />
                {file && (
                    <p className="wrap-break-word text-xs text-muted-foreground">
                        Selected: {file.name}
                    </p>
                )}
            </div>
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onView}
                disabled={!uploaded}
                className="shrink-0"
            >
                <ExternalLink className="mr-2 h-4 w-4" />
                View
            </Button>
        </div>
    );
}

function FormField({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            {children}
        </div>
    );
}

function Detail({
    icon,
    label,
    value,
}: {
    icon?: React.ReactNode;
    label: string;
    value?: string | null;
}) {
    return (
        <div className="min-w-0">
            <p className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                {icon}
                {label}
            </p>
            <p className="wrap-break-words text-sm font-medium">
                {value || "-"}
            </p>
        </div>
    );
}
