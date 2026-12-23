
"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
    ArrowLeft,
    Building2,
    KeyRound,
    Mail,
    Phone,
    MapPin,
    RefreshCw,
    UserPlus,
} from "lucide-react";

import {
    useCreateSchoolAccountMutation,
    useGetSchoolAccountsQuery,
    useGetSchoolByIdQuery,
    useResetSchoolAccountPasswordMutation,
    type SchoolAccount,
    type SchoolAccountRole,
} from "@/lib/api";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

    const {
        data: accounts = [],
        isLoading: isAccountsLoading,
        refetch: refetchAccounts,
    } = useGetSchoolAccountsQuery(schoolId, { skip: !schoolId });

    const [createAccount, { isLoading: isCreatingAccount }] =
        useCreateSchoolAccountMutation();
    const [resetPassword, { isLoading: isResettingPassword }] =
        useResetSchoolAccountPasswordMutation();

    const [accountDialogOpen, setAccountDialogOpen] = useState(false);
    const [accountError, setAccountError] = useState("");
    const [accountSuccess, setAccountSuccess] = useState("");
    const [accountForm, setAccountForm] = useState<{
        role: SchoolAccountRole;
        name: string;
        email: string;
        password: string;
    }>({
        role: "ACCOUNTANT",
        name: "",
        email: "",
        password: "",
    });

    const [resetTarget, setResetTarget] =
        useState<SchoolAccount | null>(null);
    const [resetPasswordValue, setResetPasswordValue] = useState("");
    const [resetError, setResetError] = useState("");

    function getErrorMessage(err: unknown) {
        if (
            typeof err === "object" &&
            err !== null &&
            "data" in err &&
            typeof err.data === "object" &&
            err.data !== null &&
            "message" in err.data
        ) {
            return String(err.data.message);
        }
        return "Something went wrong. Please try again.";
    }

    async function handleCreateAccount(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();
        setAccountError("");
        setAccountSuccess("");

        try {
            const result = await createAccount({
                schoolId,
                role: accountForm.role,
                name: accountForm.name.trim() || undefined,
                email: accountForm.email.trim().toLowerCase(),
                password: accountForm.password,
            }).unwrap();

            setAccountSuccess(
                `${result.data.role} login ready: ${result.data.email}`
            );
            setAccountForm({
                role: "ACCOUNTANT",
                name: "",
                email: "",
                password: "",
            });
            setAccountDialogOpen(false);
            await refetchAccounts();
        } catch (err) {
            setAccountError(getErrorMessage(err));
        }
    }

    async function handleResetPassword(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();
        if (!resetTarget) return;

        setResetError("");
        setAccountSuccess("");

        try {
            await resetPassword({
                schoolId,
                userId: resetTarget.id,
                password: resetPasswordValue,
            }).unwrap();

            setAccountSuccess(
                `Password updated for ${resetTarget.email}`
            );
            setResetTarget(null);
            setResetPasswordValue("");
            await refetchAccounts();
        } catch (err) {
            setResetError(getErrorMessage(err));
        }
    }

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
                            <Button
                                variant="outline"
                                onClick={() => router.back()}
                            >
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
                    View registered school information and manage logins.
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
                        <p className="text-sm text-muted-foreground">
                            School Name
                        </p>
                        <p className="font-medium">{school.schoolName}</p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Slug
                        </p>
                        <p className="font-medium">{school.slug}</p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Email
                        </p>
                        <p className="flex items-center gap-2 font-medium">
                            <Mail className="size-4" />
                            {school.email}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Phone
                        </p>
                        <p className="flex items-center gap-2 font-medium">
                            <Phone className="size-4" />
                            {school.phone || "N/A"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Address
                        </p>
                        <p className="flex items-center gap-2 font-medium">
                            <MapPin className="size-4" />
                            {school.address || "N/A"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            City
                        </p>
                        <p className="font-medium">{school.city || "N/A"}</p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            State
                        </p>
                        <p className="font-medium">{school.state || "N/A"}</p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Pincode
                        </p>
                        <p className="font-medium">
                            {school.pincode || "N/A"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-muted-foreground">
                            Status
                        </p>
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
                        <p className="text-sm text-muted-foreground">
                            Created At
                        </p>
                        <p className="font-medium">
                            {new Date(school.createdAt).toLocaleDateString(
                                "en-IN"
                            )}
                        </p>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                    <CardTitle className="flex items-center gap-2">
                        <UserPlus className="size-5" />
                        School Accounts
                    </CardTitle>
                    <Button
                        size="sm"
                        onClick={() => {
                            setAccountError("");
                            setAccountDialogOpen(true);
                        }}
                    >
                        <UserPlus className="mr-2 size-4" />
                        Add Login
                    </Button>
                </CardHeader>

                <CardContent className="space-y-4">
                    {accountSuccess && (
                        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                            {accountSuccess}
                        </p>
                    )}

                    {accountError && (
                        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                            {accountError}
                        </p>
                    )}

                    {isAccountsLoading ? (
                        <p className="text-sm text-muted-foreground">
                            Loading accounts...
                        </p>
                    ) : accounts.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            No accounts found for this school.
                        </p>
                    ) : (
                        <div className="divide-y rounded-lg border">
                            {accounts.map((account) => (
                                <div
                                    key={account.id}
                                    className="flex flex-wrap items-center justify-between gap-3 p-4"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {account.name}
                                        </p>
                                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                            <Mail className="size-3.5" />
                                            {account.email}
                                        </p>
                                        <div className="mt-1 flex flex-wrap gap-1.5">
                                            {account.roles.length > 0 ? (
                                                account.roles.map(
                                                    (roleName) => (
                                                        <span
                                                            key={roleName}
                                                            className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                                                        >
                                                            {roleName}
                                                        </span>
                                                    )
                                                )
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    No role assigned
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span
                                            className={
                                                account.isActive
                                                    ? "rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800"
                                                    : "rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800"
                                            }
                                        >
                                            {account.isActive
                                                ? "Active"
                                                : "Inactive"}
                                        </span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                setResetError("");
                                                setResetPasswordValue("");
                                                setResetTarget(account);
                                            }}
                                        >
                                            <KeyRound className="mr-1.5 size-3.5" />
                                            Reset Password
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Dialog
                open={accountDialogOpen}
                onOpenChange={(open) => {
                    if (!isCreatingAccount) {
                        setAccountDialogOpen(open);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add School Login</DialogTitle>
                        <DialogDescription>
                            Create an admin or accountant login for{" "}
                            {school.schoolName}. Accounts are stored in
                            the database and need no .env entries.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleCreateAccount}
                        className="space-y-4"
                    >
                        <div className="space-y-2">
                            <Label htmlFor="accountRole">Role</Label>
                            <select
                                id="accountRole"
                                value={accountForm.role}
                                onChange={(event) =>
                                    setAccountForm((previous) => ({
                                        ...previous,
                                        role: event.target
                                            .value as SchoolAccountRole,
                                    }))
                                }
                                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus:border-ring"
                            >
                                <option value="ACCOUNTANT">
                                    ACCOUNTANT
                                </option>
                                <option value="SCHOOL_OWNER">
                                    SCHOOL_OWNER
                                </option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="accountName">Name (optional)</Label>
                            <Input
                                id="accountName"
                                value={accountForm.name}
                                onChange={(event) =>
                                    setAccountForm((previous) => ({
                                        ...previous,
                                        name: event.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="accountEmail">Email</Label>
                            <Input
                                id="accountEmail"
                                type="email"
                                required
                                value={accountForm.email}
                                onChange={(event) =>
                                    setAccountForm((previous) => ({
                                        ...previous,
                                        email: event.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="accountPassword">
                                Password (min 8 characters)
                            </Label>
                            <Input
                                id="accountPassword"
                                type="password"
                                required
                                minLength={8}
                                value={accountForm.password}
                                onChange={(event) =>
                                    setAccountForm((previous) => ({
                                        ...previous,
                                        password: event.target.value,
                                    }))
                                }
                            />
                        </div>

                        {accountError && (
                            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                {accountError}
                            </p>
                        )}

                        <DialogFooter showCloseButton>
                            <Button
                                type="submit"
                                disabled={isCreatingAccount}
                            >
                                {isCreatingAccount
                                    ? "Creating..."
                                    : "Create Login"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={resetTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !isResettingPassword) {
                        setResetTarget(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Reset Password</DialogTitle>
                        <DialogDescription>
                            Set a new password for {resetTarget?.email}.
                            Existing refresh sessions will be revoked.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleResetPassword}
                        className="space-y-4"
                    >
                        <div className="space-y-2">
                            <Label htmlFor="newPassword">
                                New Password (min 8 characters)
                            </Label>
                            <Input
                                id="newPassword"
                                type="password"
                                required
                                minLength={8}
                                value={resetPasswordValue}
                                onChange={(event) =>
                                    setResetPasswordValue(
                                        event.target.value
                                    )
                                }
                            />
                        </div>

                        {resetError && (
                            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                {resetError}
                            </p>
                        )}

                        <DialogFooter showCloseButton>
                            <Button
                                type="submit"
                                disabled={isResettingPassword}
                            >
                                {isResettingPassword
                                    ? "Updating..."
                                    : "Update Password"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
