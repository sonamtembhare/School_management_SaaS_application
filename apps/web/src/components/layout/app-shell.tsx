"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    useEffect,
    useLayoutEffect,
    useState,
    type ReactNode,
} from "react";
import {
    BarChart3,
    BookOpen,
    CalendarClock,
    CalendarDays,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    FileClock,
    GraduationCap,
    Landmark,
    LayoutDashboard,
    ListTree,
    LogOut,
    Menu,
    Receipt,
    Scale,
    School,
    Tags,
    TrendingDown,
    TrendingUp,
    Users,
    Wallet,
    X,
    type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useGetSchoolProfileQuery } from "@/lib/api";
import { clearApiCache } from "@/store/store";

type NavItem = {
    label: string;
    href: string;
    icon: LucideIcon;
};

type NavGroup = {
    label: string;
    items: NavItem[];
};

const navGroups: NavGroup[] = [
    {
        label: "Overview",
        items: [
            {
                label: "Dashboard",
                href: "/dashboard",
                icon: LayoutDashboard,
            },
        ],
    },
    {
        label: "Academic Management",
        items: [
            { label: "Students", href: "/students", icon: Users },
            {
                label: "Teachers",
                href: "/teachers",
                icon: GraduationCap,
            },
            {
                label: "Attendance",
                href: "/attendance",
                icon: CalendarDays,
            },
            {
                label: "Timetable",
                href: "/timetable",
                icon: CalendarClock,
            },
        ],
    },
    {
        label: "Finance",
        items: [
            { label: "Fees", href: "/fees", icon: Wallet },
            {
                label: "Overview",
                href: "/finance",
                icon: LayoutDashboard,
            },
            {
                label: "Income",
                href: "/finance/income",
                icon: TrendingUp,
            },
            {
                label: "Expenses",
                href: "/finance/expenses",
                icon: TrendingDown,
            },
            {
                label: "Chart of Accounts",
                href: "/finance/accounts",
                icon: ListTree,
            },
            {
                label: "Categories",
                href: "/finance/categories",
                icon: Tags,
            },
            {
                label: "Journals",
                href: "/finance/journals",
                icon: BookOpen,
            },
            {
                label: "Bank Accounts",
                href: "/finance/bank-accounts",
                icon: Landmark,
            },
            {
                label: "Reconciliation",
                href: "/finance/reconciliations",
                icon: Scale,
            },
            {
                label: "Fee Collections",
                href: "/finance/fee-collections",
                icon: Receipt,
            },
            {
                label: "Reports",
                href: "/finance/reports",
                icon: BarChart3,
            },
            {
                label: "Audit Log",
                href: "/finance/audit",
                icon: FileClock,
            },
        ],
    },
    {
        label: "Examination",
        items: [
            { label: "Exams", href: "/exams", icon: ClipboardList },
            {
                label: "Marks / Results",
                href: "/marks",
                icon: BookOpen,
            },
        ],
    },
    {
        label: "Communication",
        items: [
            { label: "Homework", href: "/homework", icon: BookOpen },
        ],
    },
];

const adminRoutes = [
    "/dashboard",
    "/students",
    "/teachers",
    "/attendance",
    "/timetable",
    "/fees",
    "/finance",
    "/exams",
    "/marks",
    "/homework",
];

function isAdminPath(pathname: string | null): boolean {
    if (!pathname) {
        return false;
    }

    return adminRoutes.some(
        (route) =>
            pathname === route || pathname.startsWith(`${route}/`)
    );
}

function getVisibleGroups(role: string | null): NavGroup[] {
    // ACCOUNTANT is only authorized for fee/finance navigation. The
    // Finance audit log requires finance:manage, which only the owner has.
    if (role === "ACCOUNTANT") {
        return navGroups
            .filter((group) => group.label === "Finance")
            .map((group) => ({
                ...group,
                items: group.items.filter(
                    (item) => item.href !== "/finance/audit"
                ),
            }));
    }

    // SCHOOL_OWNER (and any other authorized school admin role) keeps
    // the full navigation. Client-side visibility is UX only.
    return navGroups;
}

function getBreadcrumb(
    pathname: string | null
): { group: string; label: string } | null {
    if (!pathname) {
        return null;
    }

    for (const group of navGroups) {
        for (const item of group.items) {
            if (
                pathname === item.href ||
                pathname.startsWith(`${item.href}/`)
            ) {
                return { group: group.label, label: item.label };
            }
        }
    }

    return null;
}

function getRoleLabel(role: string | null): string {
    if (role === "ACCOUNTANT") {
        return "Accountant";
    }

    if (role === "SCHOOL_OWNER") {
        return "School Owner";
    }

    return "Signed in";
}

// useLayoutEffect on the client (applies role before paint), useEffect on
// the server. This avoids both a hydration mismatch and a flash of the
// wrong navigation for restricted roles.
const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();

    const isAdmin = isAdminPath(pathname);

    const [role, setRole] = useState<string | null>(null);
    const [roleReady, setRoleReady] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(
        {}
    );

    // Read role after mount and on each navigation so login/logout and
    // role changes are reflected without a full layout reload.
    useIsomorphicLayoutEffect(() => {
        setRole(localStorage.getItem("userRole"));
        setRoleReady(true);
    }, [pathname]);

    // Close the mobile drawer whenever the route changes.
    useEffect(() => {
        setMobileOpen(false);
    }, [pathname]);

    // Fetch the authenticated tenant's school name for the navbar.
    // The tenant identity comes from the server-side session; a safe
    // fallback is shown until it loads or if it is unavailable.
    const { data: schoolProfile } = useGetSchoolProfileQuery(
        undefined,
        { skip: !isAdmin }
    );

    const schoolName =
        schoolProfile?.data?.schoolName?.trim() || null;

    // Defense-in-depth routing only. Backend permission middleware and
    // tenant isolation remain the authoritative authorization controls.
    useEffect(() => {
        if (!isAdmin || !roleReady) {
            return;
        }

        if (!localStorage.getItem("accessToken")) {
            router.replace("/login");
            return;
        }

        if (
            role === "ACCOUNTANT" &&
            pathname !== "/fees" &&
            !pathname.startsWith("/finance")
        ) {
            router.replace("/fees");
        }
    }, [isAdmin, pathname, role, roleReady, router]);

    // Non-admin areas (login, super admin) render untouched.
    if (!isAdmin) {
        return <>{children}</>;
    }

    const visibleGroups = roleReady ? getVisibleGroups(role) : [];
    const breadcrumb = getBreadcrumb(pathname);
    const labelsVisible = !collapsed || mobileOpen;
    const roleLabel = getRoleLabel(role);

    const handleLogout = () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("userRole");
        clearApiCache();
        router.replace("/login");
    };

    return (
        <div className="min-h-screen bg-slate-50">
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm md:hidden"
                    onClick={() => setMobileOpen(false)}
                    aria-hidden="true"
                />
            )}

            <aside
                className={cn(
                    "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-200 md:z-30 md:translate-x-0 md:transition-[width]",
                    collapsed ? "md:w-20" : "md:w-64",
                    mobileOpen ? "translate-x-0" : "-translate-x-full"
                )}
                aria-label="School admin navigation"
            >
                <div className="flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border px-4">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <School className="size-5" />
                    </span>
                    {labelsVisible && (
                        <span className="truncate text-sm font-semibold">
                            School Management
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        className="ml-auto inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:hidden"
                        aria-label="Close navigation"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
                    {!roleReady ? (
                        <div className="space-y-2 px-2">
                            <div className="h-8 animate-pulse rounded-md bg-sidebar-accent" />
                            <div className="h-8 animate-pulse rounded-md bg-sidebar-accent" />
                            <div className="h-8 animate-pulse rounded-md bg-sidebar-accent" />
                        </div>
                    ) : (
                        visibleGroups.map((group) => {
                            const groupOpen =
                                openGroups[group.label] ?? true;

                            return (
                                <div key={group.label}>
                                    {labelsVisible && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setOpenGroups(
                                                    (previous) => ({
                                                        ...previous,
                                                        [group.label]:
                                                            !groupOpen,
                                                    })
                                                )
                                            }
                                            className="flex w-full items-center justify-between px-2 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
                                            aria-expanded={groupOpen}
                                        >
                                            <span>{group.label}</span>
                                            <ChevronDown
                                                className={cn(
                                                    "size-3.5 transition-transform",
                                                    !groupOpen &&
                                                        "-rotate-90"
                                                )}
                                            />
                                        </button>
                                    )}

                                    {(collapsed || groupOpen) && (
                                        <ul className="mt-1 space-y-1">
                                            {group.items.map((item) => {
                                                const active =
                                                    pathname ===
                                                        item.href ||
                                                    pathname.startsWith(
                                                        `${item.href}/`
                                                    );
                                                const Icon = item.icon;

                                                return (
                                                    <li key={item.href}>
                                                        <Link
                                                            href={item.href}
                                                            title={
                                                                labelsVisible
                                                                    ? undefined
                                                                    : item.label
                                                            }
                                                            aria-label={
                                                                labelsVisible
                                                                    ? undefined
                                                                    : item.label
                                                            }
                                                            aria-current={
                                                                active
                                                                    ? "page"
                                                                    : undefined
                                                            }
                                                            className={cn(
                                                                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                                                                active
                                                                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                                                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                                                                !labelsVisible &&
                                                                    "md:justify-center md:px-2"
                                                            )}
                                                        >
                                                            <Icon className="size-4 shrink-0" />
                                                            {labelsVisible && (
                                                                <span className="truncate">
                                                                    {
                                                                        item.label
                                                                    }
                                                                </span>
                                                            )}
                                                        </Link>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </div>
                            );
                        })
                    )}
                </nav>

                <div className="shrink-0 border-t border-sidebar-border p-3">
                    <div
                        className={cn(
                            "flex items-center gap-3 rounded-lg px-2 py-2",
                            !labelsVisible &&
                                "md:justify-center md:px-0"
                        )}
                    >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-semibold uppercase">
                            {role ? role.slice(0, 2) : "SM"}
                        </span>
                        {labelsVisible && (
                            <div className="min-w-0">
                                <p className="truncate text-xs font-semibold">
                                    Account
                                </p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                    {roleLabel}
                                </p>
                            </div>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={handleLogout}
                        title={labelsVisible ? undefined : "Logout"}
                        aria-label={labelsVisible ? undefined : "Logout"}
                        className={cn(
                            "mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                            !labelsVisible &&
                                "md:justify-center md:px-2"
                        )}
                    >
                        <LogOut className="size-4 shrink-0" />
                        {labelsVisible && <span>Logout</span>}
                    </button>
                </div>
            </aside>

            <div
                className={cn(
                    "flex min-h-screen flex-col transition-[padding] duration-200",
                    collapsed ? "md:pl-20" : "md:pl-64"
                )}
            >
                <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
                    <button
                        type="button"
                        onClick={() => setMobileOpen(true)}
                        className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
                        aria-label="Open navigation"
                    >
                        <Menu className="size-5" />
                    </button>

                    <button
                        type="button"
                        onClick={() => setCollapsed((previous) => !previous)}
                        className="hidden size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:inline-flex"
                        aria-label={
                            collapsed
                                ? "Expand sidebar"
                                : "Collapse sidebar"
                        }
                        title={
                            collapsed
                                ? "Expand sidebar"
                                : "Collapse sidebar"
                        }
                    >
                        {collapsed ? (
                            <ChevronRight className="size-4" />
                        ) : (
                            <ChevronLeft className="size-4" />
                        )}
                    </button>

                    <div className="flex min-w-0 items-center gap-2 text-sm">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <School className="size-4" />
                        </span>
                        <span className="max-w-[9rem] truncate font-semibold text-foreground sm:max-w-[16rem]">
                            {schoolName ?? "School"}
                        </span>
                    </div>

                    <div className="hidden min-w-0 items-center gap-2 text-sm md:flex">
                        <span className="truncate text-muted-foreground">
                            {breadcrumb ? breadcrumb.group : "School Admin"}
                        </span>
                        <span className="text-muted-foreground">/</span>
                        <span className="truncate font-medium text-foreground">
                            {breadcrumb ? breadcrumb.label : "Dashboard"}
                        </span>
                    </div>

                    <div className="ml-auto flex items-center gap-2">
                        <span className="hidden items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground sm:flex">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            {roleLabel}
                        </span>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                            <LogOut className="size-4" />
                            <span className="hidden sm:inline">
                                Logout
                            </span>
                        </button>
                    </div>
                </header>

                <main className="flex-1 overflow-x-hidden">
                    {children}
                </main>
            </div>
        </div>
    );
}