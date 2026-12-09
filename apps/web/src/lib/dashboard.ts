export type DashboardData = {
    generatedAt: string;
    academicSession: {
        id: string;
        name: string;
        startDate: string;
        endDate: string;
    } | null;

    overview: {
        students: {
            total: number;
            active: number;
            newThisMonth: number;
        };
        teachers: {
            total: number;
            active: number;
            newThisMonth: number;
        };
        classes: {
            total: number;
            sections: number;
        };
        attendance: {
            date: string | null;
            isToday: boolean;
            total: number;
            present: number;
            absent: number;
            late: number;
            rate: number;
        };
        fees: {
            totalAssigned: number;
            totalCollected: number;
            outstanding: number;
            collectionRate: number;
        };
        exams: {
            total: number;
            upcoming: number;
            ongoing: number;
            completed: number;
            nextExamDate: string | null;
        };
    };

    attendance: {
        date: string | null;
        isToday: boolean;
        total: number;
        present: number;
        absent: number;
        late: number;
        other: number;
        rate: number;
        byClass: Array<{
            classId: string;
            className: string;
            total: number;
            present: number;
            absent: number;
            late: number;
            rate: number;
        }>;
        trend: Array<{
            date: string;
            present: number;
            absent: number;
            late: number;
            total: number;
            rate: number;
        }>;
    };

    fees: {
        totalAssigned: number;
        totalCollected: number;
        outstanding: number;
        collectionRate: number;
        thisMonthCollected: number;
        statusCounts: {
            paid: number;
            partial: number;
            pending: number;
            other: number;
            total: number;
        };
        trend: Array<{
            month: string;
            collected: number;
            payments: number;
        }>;
        recentPayments: Array<{
            id: string;
            studentName: string;
            feeName: string;
            amount: number;
            paymentDate: string;
            paymentMethod: string;
            status: string;
        }>;
    };

    upcomingExams: Array<{
        id: string;
        name: string;
        className: string;
        subjectName: string;
        examDate: string;
        status: string;
        maxMarks: number;
        daysUntil: number;
    }>;

    upcomingHomework: Array<{
        id: string;
        title: string;
        className: string;
        sectionName: string;
        subjectName: string;
        assignedDate: string;
        dueDate: string;
        status: string;
        daysUntil: number;
    }>;

    announcements: Array<{
        id: string;
        title: string;
        content: string;
        targetAudience: string;
        publishedAt: string | null;
        authorName: string;
    }>;

    recentActivity: Array<{
        id: string;
        type: "student" | "fee" | "exam" | "homework";
        title: string;
        description: string;
        occurredAt: string;
    }>;

    classStrength: Array<{
        classId: string;
        className: string;
        students: number;
        capacity: number;
        fillRate: number;
    }>;
};

export type DashboardResponse = {
    success: boolean;
    message: string;
    data: DashboardData;
};

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
});

const monthFormatter = new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
});

const numberFormatter = new Intl.NumberFormat("en-IN");

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
});

const percentFormatter = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 1,
});

function parseDateOnly(value: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

    if (!match) {
        return null;
    }

    const date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3])
    );

    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

export function formatCurrency(value: number): string {
    return currencyFormatter.format(value);
}

export function formatPercent(value: number): string {
    return `${percentFormatter.format(value)}%`;
}

export function formatDate(value: string | null | undefined): string {
    if (!value) {
        return "—";
    }

    const date = parseDateOnly(value);

    if (date) {
        return dateFormatter.format(date);
    }

    const parsed = new Date(value);

    return Number.isNaN(parsed.getTime())
        ? value
        : dateFormatter.format(parsed);
}

export function formatMonth(value: string): string {
    const match = /^(\d{4})-(\d{2})$/.exec(value);

    if (!match) {
        return value;
    }

    return monthFormatter.format(
        new Date(Number(match[1]), Number(match[2]) - 1, 1)
    );
}

export function formatDateTime(value: string | null | undefined): string {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? value
        : dateTimeFormatter.format(date);
}

export function formatLongDate(date: Date): string {
    return new Intl.DateTimeFormat("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(date);
}

export function formatRelativeDays(daysUntil: number): string {
    if (daysUntil === 0) {
        return "Today";
    }

    if (daysUntil === 1) {
        return "Tomorrow";
    }

    if (daysUntil > 1) {
        return `In ${daysUntil} days`;
    }

    if (daysUntil === -1) {
        return "Yesterday";
    }

    return `${Math.abs(daysUntil)} days ago`;
}

export function formatAudience(value: string): string {
    if (!value) {
        return "All";
    }

    return value
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function getInitials(value: string): string {
    return value
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");
}

export function getStatusBadgeClass(status: string): string {
    switch (status.toLowerCase()) {
        case "paid":
        case "completed":
        case "present":
        case "published":
            return "border-emerald-200 bg-emerald-50 text-emerald-700";
        case "partial":
        case "ongoing":
        case "late":
            return "border-amber-200 bg-amber-50 text-amber-700";
        case "pending":
        case "upcoming":
            return "border-blue-200 bg-blue-50 text-blue-700";
        case "absent":
        case "cancelled":
        case "draft":
            return "border-rose-200 bg-rose-50 text-rose-700";
        default:
            return "border-slate-200 bg-slate-50 text-slate-600";
    }
}
