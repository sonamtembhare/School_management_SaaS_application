
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "./api-url";
import type { DashboardResponse } from "./dashboard";
import type {
    SchoolProfile,
    SchoolGalleryData,
    UploadGalleryResult,
} from "./school";

// --------------------------------------------------
// Shared Types
// --------------------------------------------------

export type ApiResponse<T> = {
    success: boolean;
    message: string;
    data: T;
};

export type SchoolOverview = {
    totalSchools: number;
    activeSchools: number;
    suspendedSchools: number;
    totalUsers: number;
};
export type SchoolSummary = {
    id: string;
    schoolName: string;
    slug: string;
    email: string;
    phone: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    isActive: boolean;
    createdAt: string;
};
export type CreateSchoolPayload = {
    schoolName: string;
    schoolSlug: string;
    email: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    adminPassword: string;
};
export type SchoolAccountRole = "SCHOOL_OWNER" | "ACCOUNTANT";
export type SchoolAccount = {
    id: string;
    name: string;
    email: string;
    isActive: boolean;
    roles: string[];
};
export type CreateSchoolAccountPayload = {
    schoolId: string;
    role: SchoolAccountRole;
    name?: string;
    email: string;
    password: string;
};
export type ResetSchoolAccountPasswordPayload = {
    schoolId: string;
    userId: string;
    password: string;
};


// --------------------------------------------------
// Query Parameters
// --------------------------------------------------

export type HomeworkQueryParams = {
    classId?: string;
    sectionId?: string;
    subjectId?: string;
    date?: string;
};

export type ExamQueryParams = {
    academicSessionId?: string;
    classId?: string;
    subjectId?: string;
};

export type TimetableQueryParams = {
    academicSessionId?: string;
    classId?: string;
    sectionId?: string;
    teacherId?: string;
    subjectId?: string;
    weekday?: string;
    status?: string;
};

const buildQueryString = (
    params?: Record<string, string | number | boolean | undefined>
): string => {
    if (!params) return "";

    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== "") {
            searchParams.set(key, String(value));
        }
    });

    const query = searchParams.toString();
    return query ? `?${query}` : "";
};

// --------------------------------------------------
// Exam Types
// --------------------------------------------------

export type Exam = {
    id: string;
    name: string;
    description?: string | null;
    academicSessionId: string;
    academicSessionName: string;
    classId: string;
    className: string;
    subjectId: string;
    subjectName: string;
    examDate: string;
    endDate: string;
    maxMarks: number;
    passingMarks: number;
    status: string;
    marksCount: number;
    createdAt: string;
    updatedAt: string;
};

export type CreateExamBody = {
    name: string;
    academicSessionId: string;
    classId: string;
    subjectId: string;
    code?: string;
    title?: string;
    term?: string;
    year?: string;
    description?: string;
    examDate?: string;
    endDate?: string;
    maxMarks?: number;
    passingMarks?: number;
};

export type UpdateExamPath = {
    id: string;
    body: CreateExamBody;
};

export type ExamOptions = {
    academicSessions: Array<{
        id: string;
        name: string;
        isCurrent: boolean;
    }>;
    classes: Array<{
        id: string;
        name: string;
    }>;
    subjects: Array<{
        id: string;
        name: string;
        code?: string;
    }>;
};

export type CreateSubjectBody = {
    name: string;
    code?: string;
    description?: string;
};

export type SaveMarksBody = {
    marks: any;
    remarks?: string;
};
export type ExamResults = ApiResponse<{
    exam: {
        id: string;
        name: string;
        description: string | null;
        academicSessionId: string;
        academicSessionName: string;
        classId: string;
        className: string;
        subjectId: string;
        subjectName: string;
        examDate: string;
        endDate: string;
        maxMarks: number;
        passingMarks: number;
        status: string;
        marksCount: number;
        createdAt: string;
        updatedAt: string;
    };
    students: Array<{
        enrollmentId: string;
        studentId: string;
        admissionNumber: string;
        firstName: string;
        lastName: string;
        rollNumber: string | null;
        sectionName: string;
        markId: string | null;
        obtainedMarks: number | null;
        remarks: string | null;
        percentage: number | null;
        grade: string | null;
        result: "PENDING" | "PASS" | "FAIL";
        isPassed: boolean | null;
    }>;
    summary: {
        totalStudents: number;
        enteredCount: number;
        pendingCount: number;
        passedCount: number;
        failedCount: number;
        averagePercentage: number;
        highestPercentage: number;
        lowestPercentage: number;
        passPercentage: number;
    };
}>;


// --------------------------------------------------
// Homework Types
// --------------------------------------------------

export type Homework = {
    id: string;
    academicSessionId: string;
    academicSessionName: string;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    subjectId: string;
    subjectName: string;
    assignedBy: string;
    assignedByName: string;
    assignedByEmployeeNumber: string;
    title: string;
    description?: string | null;
    assignedDate: string;
    dueDate: string;
    attachmentUrl?: string | null;
    status: string;
    createdAt: string;
    updatedAt: string;
};

export type CreateHomeworkBody = {
    academicSessionId: string;
    classId: string;
    sectionId: string;
    subjectId: string;
    assignedBy: string;
    title: string;
    description?: string;
    assignedDate: string;
    dueDate: string;
    attachmentUrl?: string;
};

export type UpdateHomeworkPath = {
    id: string;
    body: CreateHomeworkBody;
};

export type HomeworkById = Homework;

export type HomeworkOptions = {
    academicSessions: Array<{
        id: string;
        name: string;
        startDate: string;
        endDate: string;
        isCurrent: boolean;
    }>;
    classes: Array<{
        id: string;
        name: string;
        numericValue: number | null;
    }>;
    sections: Array<{
        id: string;
        classId: string;
        academicSessionId: string;
        name: string;
        capacity: number;
    }>;
    subjects: Array<{
        id: string;
        name: string;
        code?: string;
    }>;
    employees: Array<{
        id: string;
        employeeNumber: string;
        firstName: string;
        lastName: string | null;
        designation: string;
        isActive: boolean;
    }>;
};

// --------------------------------------------------
// Timetable Types
// --------------------------------------------------

export type TimetableEntry = {
    id: string;
    academicSessionId: string;
    academicSessionName: string;
    classId: string;
    className: string;
    sectionId: string;
    sectionName: string;
    subjectId: string;
    subjectName: string;
    teacherId: string;
    teacherName: string;
    teacherDesignation: string;
    teacherEmployeeNumber: string;
    weekday: string;
    startTime: string;
    endTime: string;
    room: string | null;
    status: string;
    createdAt: string;
    updatedAt: string;
};

export type TimetableEntryById = TimetableEntry;
export type TimetableEntrySelection = TimetableEntry;

export type CreateTimetableBody = {
    academicSessionId: string;
    classId: string;
    sectionId: string;
    subjectId: string;
    teacherId: string;
    weekday: string;
    startTime: string;
    endTime: string;
    room?: string;
};

export type UpdateTimetablePath = {
    id: string;
    body: CreateTimetableBody;
};

export type TimetableOptions = {
    academicSessions: Array<{
        id: string;
        name: string;
        startDate: string;
        endDate: string;
        isCurrent: boolean;
    }>;
    classes: Array<{
        id: string;
        name: string;
        numericValue: number | null;
    }>;
    sections: Array<{
        id: string;
        classId: string;
        academicSessionId: string;
        name: string;
        capacity: number;
    }>;
    subjects: Array<{
        id: string;
        name: string;
        code?: string;
    }>;
    teachers: Array<{
        id: string;
        employeeNumber: string;
        firstName: string;
        lastName: string;
        designation: string;
        isActive: boolean;
    }>;
};

// --------------------------------------------------
// Finance Types
// --------------------------------------------------

export type FinancePagination = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

export type FinancePaged<T> = ApiResponse<{
    items: T[];
    pagination: FinancePagination;
}>;

export type FinanceAccount = {
    id: string;
    code: string;
    name: string;
    type: string;
    parentId: string | null;
    isCash: boolean;
    isSystem: boolean;
    isActive: boolean;
    openingBalance: string;
    openingDate: string | null;
    description: string | null;
    createdAt: string;
    updatedAt: string;
};

export type FinanceCategory = {
    id: string;
    kind: string;
    name: string;
    accountId: string | null;
    accountCode: string | null;
    accountName: string | null;
    isSystem: boolean;
    isActive: boolean;
    description: string | null;
    createdAt: string;
    updatedAt: string;
};

export type FinanceIncome = {
    id: string;
    categoryId: string;
    categoryName?: string | null;
    amount: string;
    incomeDate: string;
    paymentMode: string;
    bankAccountId: string | null;
    bankName?: string | null;
    accountNumberLast4?: string | null;
    referenceNumber: string | null;
    description: string | null;
    receiptKey: string | null;
    status: string;
    journalId: string | null;
    voucherNumber?: string | null;
    createdBy: string | null;
    createdAt: string;
    updatedAt: string;
};

export type FinanceExpense = {
    id: string;
    categoryId: string;
    categoryName?: string | null;
    amount: string;
    expenseDate: string;
    paymentMode: string;
    bankAccountId: string | null;
    bankName?: string | null;
    accountNumberLast4?: string | null;
    vendorName: string | null;
    invoiceNumber: string | null;
    description: string | null;
    receiptKey: string | null;
    approvalStatus: string;
    approvedBy: string | null;
    approverName?: string | null;
    approvedAt: string | null;
    status: string;
    journalId: string | null;
    voucherNumber?: string | null;
    createdBy: string | null;
    creatorName?: string | null;
    createdAt: string;
    updatedAt: string;
};

export type FinanceJournalLine = {
    id: string;
    accountId: string;
    accountCode: string;
    accountName: string;
    debit: string;
    credit: string;
    description: string | null;
    createdAt: string;
};

export type FinanceJournal = {
    id: string;
    voucherNumber: string;
    voucherType: string;
    entryDate: string;
    narration: string | null;
    referenceType: string | null;
    referenceId: string | null;
    status: string;
    reversalOfId: string | null;
    totalDebit: string;
    totalCredit: string;
    postedBy: string | null;
    postedByName?: string | null;
    postedAt: string | null;
    createdAt: string;
    lineCount?: number;
    lines?: FinanceJournalLine[];
};

export type FinanceBankAccount = {
    id: string;
    bankName: string;
    accountName: string;
    accountNumberLast4: string;
    branch: string | null;
    ifsc: string | null;
    openingBalance: string;
    openingDate: string | null;
    accountId: string;
    ledgerCode?: string;
    ledgerName?: string;
    isActive: boolean;
    createdBy: string | null;
    createdAt: string;
    updatedAt: string;
};

export type FinanceBankTransaction = {
    id: string;
    bankAccountId: string;
    bankName?: string;
    accountNumberLast4?: string;
    transactionDate: string;
    type: string;
    amount: string;
    reference: string | null;
    description: string | null;
    transferGroupId: string | null;
    reconciliationId: string | null;
    journalId: string | null;
    createdBy: string | null;
    createdAt: string;
};

export type FinanceReconciliation = {
    id: string;
    bankAccountId: string;
    bankName?: string;
    accountNumberLast4?: string;
    statementDate: string;
    statementBalance: string;
    bookBalance: string;
    difference: string;
    status: string;
    notes: string | null;
    reconciledBy: string | null;
    reconciledAt: string | null;
    createdAt: string;
    transactionCount?: number;
    transactions?: Array<{
        id: string;
        transactionDate: string;
        type: string;
        amount: string;
        reference: string | null;
        description: string | null;
        journalId: string | null;
    }>;
};

export type FinanceFeeCollection = {
    id: string;
    studentId: string;
    studentFirstName: string | null;
    studentLastName: string | null;
    studentAdmissionNumber: string | null;
    feeStructureId: string;
    feeName: string | null;
    amount: string;
    paymentMethod: string;
    transactionReference: string | null;
    paymentDate: string;
    status: string;
    receivedBy: string | null;
    createdAt: string;
    journalId: string | null;
    voucherNumber: string | null;
    journalEntryDate: string | null;
};

export type FinanceSummary = {
    period: {
        fromDate: string | null;
        toDate: string | null;
    };
    totals: {
        income: string;
        incomeCount: number;
        expenses: string;
        expenseCount: number;
        net: string;
        pendingExpenses: string;
        pendingExpenseCount: number;
    };
    incomeByCategory: Array<{
        categoryId: string;
        categoryName: string;
        total: string;
        count: number;
    }>;
    expenseByCategory: Array<{
        categoryId: string;
        categoryName: string;
        total: string;
        count: number;
    }>;
    monthlyTrend: Array<{
        month: string;
        income: string;
        expense: string;
    }>;
    accountBalances: Array<{
        id: string;
        code: string;
        name: string;
        type: string;
        isCash: boolean;
        balance: string;
    }>;
    bankAccounts: Array<{
        id: string;
        bankName: string;
        accountName: string;
        accountNumberLast4: string;
        branch: string | null;
        ifsc: string | null;
        accountId: string;
        isActive: boolean;
        bookBalance: string;
    }>;
    recentIncome: Array<{
        id: string;
        amount: string;
        incomeDate: string;
        categoryName: string;
        referenceNumber: string | null;
        description: string | null;
        createdAt: string;
    }>;
    recentExpenses: Array<{
        id: string;
        amount: string;
        expenseDate: string;
        categoryName: string;
        vendorName: string | null;
        description: string | null;
        approvalStatus: string;
        status: string;
        createdAt: string;
    }>;
};

export type FinanceTrialBalance = {
    period: {
        fromDate: string | null;
        toDate: string | null;
    };
    accounts: Array<{
        accountId: string;
        code: string;
        name: string;
        type: string;
        debit: string;
        credit: string;
        net: string;
    }>;
    totals: {
        debit: string;
        credit: string;
        balanced: boolean;
    };
};

export type FinanceAuditLog = {
    id: string;
    tenantId: string | null;
    userId: string | null;
    action: string;
    resource: string;
    resourceId: string | null;
    oldValues: Record<string, unknown> | null;
    newValues: Record<string, unknown> | null;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: string;
};

export type FinanceListQuery = {
    page?: number;
    limit?: number;
    search?: string;
};

export type FinancePeriodQuery = {
    fromDate?: string;
    toDate?: string;
};

export type FinanceAccountQuery = FinanceListQuery & {
    type?: string;
    isActive?: string;
};

export type FinanceCategoryQuery = FinanceListQuery & {
    kind?: string;
    isActive?: string;
};

export type FinanceIncomeQuery = FinanceListQuery & {
    categoryId?: string;
    status?: string;
    paymentMode?: string;
    fromDate?: string;
    toDate?: string;
};

export type FinanceExpenseQuery = FinanceListQuery & {
    categoryId?: string;
    approvalStatus?: string;
    status?: string;
    paymentMode?: string;
    fromDate?: string;
    toDate?: string;
};

export type FinanceJournalQuery = FinanceListQuery & {
    voucherType?: string;
    status?: string;
    referenceType?: string;
    fromDate?: string;
    toDate?: string;
};

export type FinanceBankAccountQuery = FinanceListQuery & {
    isActive?: string;
};

export type FinanceBankTransactionQuery = FinanceListQuery & {
    bankAccountId?: string;
    type?: string;
    isReconciled?: string;
    fromDate?: string;
    toDate?: string;
};

export type FinanceReconciliationQuery = FinanceListQuery & {
    bankAccountId?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
};

export type FinanceFeeCollectionQuery = FinanceListQuery & {
    studentId?: string;
    posted?: string;
    fromDate?: string;
    toDate?: string;
};

export type FinanceAuditQuery = FinanceListQuery & {
    resource?: string;
    resourceId?: string;
    action?: string;
    fromDate?: string;
    toDate?: string;
};

export type CreateFinanceAccountBody = {
    code: string;
    name: string;
    type: string;
    parentId?: string | null;
    isCash?: boolean;
    openingBalance?: string;
    openingDate?: string | null;
    description?: string;
};

export type UpdateFinanceAccountBody =
    Partial<CreateFinanceAccountBody> & { isActive?: boolean };

export type CreateFinanceCategoryBody = {
    kind: string;
    name: string;
    accountId: string;
    description?: string;
};

export type UpdateFinanceCategoryBody =
    Partial<CreateFinanceCategoryBody> & { isActive?: boolean };

export type CreateFinanceIncomeBody = {
    categoryId: string;
    amount: string;
    incomeDate: string;
    paymentMode: string;
    bankAccountId?: string | null;
    referenceNumber?: string;
    description?: string;
    receiptKey?: string;
};

export type CreateFinanceExpenseBody = {
    categoryId: string;
    amount: string;
    expenseDate: string;
    paymentMode: string;
    bankAccountId?: string | null;
    vendorName?: string;
    invoiceNumber?: string;
    description?: string;
    receiptKey?: string;
};

export type CreateFinanceJournalBody = {
    voucherType: string;
    entryDate: string;
    narration?: string;
    lines: Array<{
        accountId: string;
        debit?: string;
        credit?: string;
        description?: string;
    }>;
};

export type CreateFinanceBankAccountBody = {
    bankName: string;
    accountName: string;
    accountNumber: string;
    branch?: string;
    ifsc?: string;
    openingBalance?: string;
    openingDate?: string | null;
    accountId?: string;
    isActive?: boolean;
};

export type CreateFinanceBankTransactionBody = {
    bankAccountId: string;
    transactionDate: string;
    type: string;
    amount: string;
    reference?: string;
    description?: string;
};

export type CreateFinanceReconciliationBody = {
    bankAccountId: string;
    statementDate: string;
    statementBalance: string;
    transactionIds?: string[];
    notes?: string;
};

// --------------------------------------------------
// School API
// --------------------------------------------------

export const api = createApi({
    reducerPath: "api",

    // Always refresh tenant-scoped data when a view remounts, in addition
    // to clearing the cache on login/logout.
    refetchOnMountOrArgChange: true,

    baseQuery: fetchBaseQuery({
        baseUrl: API_BASE_URL,

        prepareHeaders: (headers) => {
            if (typeof window !== "undefined") {
                const token = localStorage.getItem("accessToken");

                if (token) {
                    headers.set("authorization", `Bearer ${token}`);
                }
            }

            return headers;
        },
    }),

    tagTypes: [
        "Auth",
        "Students",
        "Teachers",
        "Classes",
        "Sections",
        "Attendance",
        "StudentFees",
        "Dashboard",
        "Exams",
        "ExamOptions",
        "ExamResults",
        "Subjects",
        "Homework",
        "HomeworkOptions",
        "Timetable",
        "TimetableOptions",
        "School",
        "SchoolGallery",
        "FinanceAccounts",
        "FinanceCategories",
        "FinanceIncome",
        "FinanceExpenses",
        "FinanceJournals",
        "FinanceBankAccounts",
        "FinanceBankTransactions",
        "FinanceReconciliations",
        "FinanceFeeCollections",
        "FinanceSummary",
        "FinanceAudit",
    ],

    endpoints: (builder) => ({
        // Health
        getHealth: builder.query<
            { success: boolean; message: string },
            void
        >({
            query: () => "/",
        }),

        // Students
        getStudents: builder.query<any, void>({
            query: () => "/api/students",
            providesTags: ["Students"],
        }),

        createStudent: builder.mutation<any, any>({
            query: (body) => ({
                url: "/api/students",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Students"],
        }),

        updateStudent: builder.mutation<
            any,
            { id: string; body: any }
        >({
            query: ({ id, body }) => ({
                url: `/api/students/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["Students"],
        }),

        deleteStudent: builder.mutation<any, string>({
            query: (id) => ({
                url: `/api/students/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Students"],
        }),

        // Classes
        getClasses: builder.query<any, void>({
            query: () => "/api/classes",
            providesTags: ["Classes"],
        }),

        // Sections
        getSections: builder.query<any, string>({
            query: (classId) =>
                `/api/sections?classId=${encodeURIComponent(classId)}`,
            providesTags: ["Sections"],
        }),

        // Teachers
        getTeachers: builder.query<any, void>({
            query: () => "/api/teachers",
            providesTags: ["Teachers"],
        }),

        getTeacherById: builder.query<any, string>({
            query: (id) => `/api/teachers/${id}`,
            providesTags: ["Teachers"],
        }),

        createTeacher: builder.mutation<any, any>({
            query: (body) => ({
                url: "/api/teachers",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Teachers"],
        }),

        updateTeacher: builder.mutation<
            any,
            { id: string; body: any }
        >({
            query: ({ id, body }) => ({
                url: `/api/teachers/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["Teachers"],
        }),

        // Attendance
        createAttendance: builder.mutation<any, any>({
            query: (body) => ({
                url: "/api/attendance",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Attendance"],
        }),

        getAttendanceByDate: builder.query<any, string>({
            query: (date) =>
                `/api/attendance/date?date=${encodeURIComponent(date)}`,
            providesTags: ["Attendance"],
        }),

        getStudentAttendance: builder.query<any, string>({
            query: (studentId) =>
                `/api/attendance/student/${studentId}`,
            providesTags: ["Attendance"],
        }),

        updateAttendance: builder.mutation<
            any,
            { id: string; body: any }
        >({
            query: ({ id, body }) => ({
                url: `/api/attendance/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["Attendance"],
        }),

        // Fee Structures
        getFeeStructures: builder.query<any, void>({
            query: () => "/api/fees/structures",
            providesTags: ["StudentFees"],
        }),

        // Student Fee Assignments
        getStudentFeeAssignments: builder.query<any, void>({
            query: () => "/api/student-fees",
            providesTags: ["StudentFees"],
        }),

        createStudentFeeAssignment: builder.mutation<any, any>({
            query: (body) => ({
                url: "/api/student-fees",
                method: "POST",
                body,
            }),
            invalidatesTags: ["StudentFees"],
        }),

        getStudentFeePayments: builder.query<any, void>({
            query: () => "/api/student-fees/payments",
            providesTags: ["StudentFees"],
        }),

        createStudentFeePayment: builder.mutation<
            any,
            {
                assignmentId: string;
                body: {
                    amount: string;
                    paymentMethod: string;
                    transactionReference: string | null;
                    paymentDate: string;
                };
            }
        >({
            query: ({ assignmentId, body }) => ({
                url: `/api/student-fees/${assignmentId}/payments`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["StudentFees"],
        }),

        // Dashboard
        getDashboard: builder.query<DashboardResponse, void>({
            query: () => "/api/dashboard/",
            providesTags: ["Dashboard"],
            keepUnusedDataFor: 0,
        }),

        // School branding / gallery
        // Tenant-scoped: never reuse cached data across account switches.
        getSchoolProfile: builder.query<
            ApiResponse<SchoolProfile>,
            void
        >({
            query: () => "/api/school/profile",
            providesTags: ["School"],
            keepUnusedDataFor: 0,
        }),

        getSchoolGallery: builder.query<
            ApiResponse<SchoolGalleryData>,
            void
        >({
            query: () => "/api/school/gallery",
            providesTags: ["SchoolGallery"],
            keepUnusedDataFor: 0,
        }),

        uploadSchoolProfilePhoto: builder.mutation<
            ApiResponse<{
                hasProfileImage: boolean;
                profileImageUrl: string | null;
            }>,
            File
        >({
            query: (file) => {
                const body = new FormData();
                body.append("profilePhoto", file);

                return {
                    url: "/api/school/profile/photo",
                    method: "POST",
                    body,
                };
            },
            invalidatesTags: ["School"],
        }),

        uploadSchoolGalleryImages: builder.mutation<
            ApiResponse<UploadGalleryResult>,
            { category: string; files: File[] }
        >({
            query: ({ category, files }) => {
                const body = new FormData();
                body.append("category", category);
                files.forEach((file) =>
                    body.append("images", file)
                );

                return {
                    url: "/api/school/gallery",
                    method: "POST",
                    body,
                };
            },
            invalidatesTags: ["SchoolGallery"],
        }),

        deleteSchoolGalleryImage: builder.mutation<
            ApiResponse<{ id: string }>,
            string
        >({
            query: (id) => ({
                url: `/api/school/gallery/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["SchoolGallery"],
        }),

        // Exams
        getExams: builder.query<
            { data: Exam[] },
            ExamQueryParams | void
        >({
            query: (params) =>
                `/api/exams${buildQueryString(params as Record<string, string | undefined> | undefined)}`,
            providesTags: ["Exams"],
        }),

        createExam: builder.mutation<any, CreateExamBody>({
            query: (body) => ({
                url: "/api/exams/",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Exams"],
        }),

        updateExam: builder.mutation<any, UpdateExamPath>({
            query: ({ id, body }) => ({
                url: `/api/exams/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["Exams"],
        }),

        deleteExam: builder.mutation<any, string>({
            query: (id) => ({
                url: `/api/exams/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Exams"],
        }),

        getExamOptions: builder.query<
            { data: ExamOptions },
            void
        >({
            query: () => "/api/exams/options",
            providesTags: ["ExamOptions"],
        }),

        createSubject: builder.mutation<any, CreateSubjectBody>({
            query: (body) => ({
                url: "/api/exams/subjects",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Subjects"],
        }),

        getExamResults: builder.query<ExamResults, string>({
            query: (examId) => `/api/exams/${examId}/results`,
            providesTags: ["ExamResults"],
        }),

        saveExamMarks: builder.mutation<
            any,
            { examId: string; marks: any }
        >({
            query: ({ examId, marks }) => ({
                url: `/api/exams/${examId}/marks`,
                method: "PUT",
                body: marks,
            }),
            invalidatesTags: ["ExamResults"],
        }),

        // Homework
        getHomework: builder.query<
            { data: Homework[] },
            HomeworkQueryParams | void
        >({
            query: (params) =>
                `/api/homework${buildQueryString(params as Record<string, string | undefined> | undefined)}`,
            providesTags: ["Homework"],
        }),

        createHomework: builder.mutation<any, CreateHomeworkBody>({
            query: (body) => ({
                url: "/api/homework/",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Homework"],
        }),

        updateHomework: builder.mutation<any, UpdateHomeworkPath>({
            query: ({ id, body }) => ({
                url: `/api/homework/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["Homework"],
        }),

        deleteHomework: builder.mutation<any, string>({
            query: (id) => ({
                url: `/api/homework/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Homework"],
        }),

        getHomeworkOptions: builder.query<
            { data: HomeworkOptions },
            void
        >({
            query: () => "/api/homework/options",
            providesTags: ["HomeworkOptions"],
        }),

        getHomeworkById: builder.query<
            { data: HomeworkById },
            string
        >({
            query: (id) => `/api/homework/${id}`,
            providesTags: ["Homework"],
        }),

        // Timetable
        getTimetable: builder.query<
            { data: TimetableEntry[] },
            TimetableQueryParams | void
        >({
            query: (params) =>
                `/api/timetable${buildQueryString(params as Record<string, string | undefined> | undefined)}`,
            providesTags: ["Timetable"],
        }),

        createTimetableEntry: builder.mutation<
            any,
            CreateTimetableBody
        >({
            query: (body) => ({
                url: "/api/timetable/",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Timetable"],
        }),

        updateTimetableEntry: builder.mutation<
            any,
            UpdateTimetablePath
        >({
            query: ({ id, body }) => ({
                url: `/api/timetable/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["Timetable"],
        }),

        deleteTimetableEntry: builder.mutation<any, string>({
            query: (id) => ({
                url: `/api/timetable/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Timetable"],
        }),

        getTimetableOptions: builder.query<
            { data: TimetableOptions },
            void
        >({
            query: () => "/api/timetable/options",
            providesTags: ["TimetableOptions"],
        }),

        getTimetableEntryById: builder.query<
            { data: TimetableEntryById },
            string
        >({
            query: (id) => `/api/timetable/${id}`,
            providesTags: ["Timetable"],
        }),

        // --------------------------------------------------
        // Finance
        // --------------------------------------------------

        setupFinance: builder.mutation<ApiResponse<unknown>, void>({
            query: () => ({
                url: "/api/finance/setup",
                method: "POST",
            }),
            invalidatesTags: [
                "FinanceAccounts",
                "FinanceCategories",
                "FinanceSummary",
            ],
        }),

        // Accounts
        getFinanceAccounts: builder.query<
            FinancePaged<FinanceAccount>,
            FinanceAccountQuery | void
        >({
            query: (params) =>
                `/api/finance/accounts${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceAccounts"],
        }),

        getFinanceAccountById: builder.query<
            ApiResponse<
                FinanceAccount & {
                    parent: {
                        id: string;
                        code: string;
                        name: string;
                    } | null;
                    usage: {
                        journalLines: number;
                        categories: number;
                        bankAccounts: number;
                    };
                }
            >,
            string
        >({
            query: (id) => `/api/finance/accounts/${id}`,
            providesTags: ["FinanceAccounts"],
        }),

        createFinanceAccount: builder.mutation<
            ApiResponse<FinanceAccount>,
            CreateFinanceAccountBody
        >({
            query: (body) => ({
                url: "/api/finance/accounts",
                method: "POST",
                body,
            }),
            invalidatesTags: ["FinanceAccounts", "FinanceSummary"],
        }),

        updateFinanceAccount: builder.mutation<
            ApiResponse<FinanceAccount>,
            { id: string; body: UpdateFinanceAccountBody }
        >({
            query: ({ id, body }) => ({
                url: `/api/finance/accounts/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["FinanceAccounts", "FinanceSummary"],
        }),

        updateFinanceAccountStatus: builder.mutation<
            ApiResponse<FinanceAccount>,
            { id: string; isActive: boolean }
        >({
            query: ({ id, isActive }) => ({
                url: `/api/finance/accounts/${id}/status`,
                method: "PATCH",
                body: { isActive },
            }),
            invalidatesTags: ["FinanceAccounts", "FinanceSummary"],
        }),

        deleteFinanceAccount: builder.mutation<
            ApiResponse<{ id: string }>,
            string
        >({
            query: (id) => ({
                url: `/api/finance/accounts/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["FinanceAccounts", "FinanceSummary"],
        }),

        // Categories
        getFinanceCategories: builder.query<
            FinancePaged<FinanceCategory>,
            FinanceCategoryQuery | void
        >({
            query: (params) =>
                `/api/finance/categories${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceCategories"],
        }),

        createFinanceCategory: builder.mutation<
            ApiResponse<FinanceCategory>,
            CreateFinanceCategoryBody
        >({
            query: (body) => ({
                url: "/api/finance/categories",
                method: "POST",
                body,
            }),
            invalidatesTags: ["FinanceCategories"],
        }),

        updateFinanceCategory: builder.mutation<
            ApiResponse<FinanceCategory>,
            { id: string; body: UpdateFinanceCategoryBody }
        >({
            query: ({ id, body }) => ({
                url: `/api/finance/categories/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["FinanceCategories"],
        }),

        updateFinanceCategoryStatus: builder.mutation<
            ApiResponse<FinanceCategory>,
            { id: string; isActive: boolean }
        >({
            query: ({ id, isActive }) => ({
                url: `/api/finance/categories/${id}/status`,
                method: "PATCH",
                body: { isActive },
            }),
            invalidatesTags: ["FinanceCategories"],
        }),

        deleteFinanceCategory: builder.mutation<
            ApiResponse<{ id: string }>,
            string
        >({
            query: (id) => ({
                url: `/api/finance/categories/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["FinanceCategories"],
        }),

        // Income
        getFinanceIncome: builder.query<
            FinancePaged<FinanceIncome>,
            FinanceIncomeQuery | void
        >({
            query: (params) =>
                `/api/finance/income${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceIncome"],
        }),

        getFinanceIncomeById: builder.query<
            ApiResponse<
                FinanceIncome & {
                    category: {
                        id: string;
                        name: string;
                        kind: string;
                    } | null;
                    bankAccount: FinanceBankAccount | null;
                }
            >,
            string
        >({
            query: (id) => `/api/finance/income/${id}`,
            providesTags: ["FinanceIncome"],
        }),

        createFinanceIncome: builder.mutation<
            ApiResponse<{ income: FinanceIncome; journal: FinanceJournal }>,
            CreateFinanceIncomeBody
        >({
            query: (body) => ({
                url: "/api/finance/income",
                method: "POST",
                body,
            }),
            invalidatesTags: [
                "FinanceIncome",
                "FinanceJournals",
                "FinanceBankTransactions",
                "FinanceSummary",
                "FinanceAccounts",
            ],
        }),

        updateFinanceIncome: builder.mutation<
            ApiResponse<FinanceIncome>,
            {
                id: string;
                body: {
                    referenceNumber?: string | null;
                    description?: string | null;
                    receiptKey?: string | null;
                };
            }
        >({
            query: ({ id, body }) => ({
                url: `/api/finance/income/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["FinanceIncome"],
        }),

        reverseFinanceIncome: builder.mutation<
            ApiResponse<unknown>,
            { id: string; narration?: string }
        >({
            query: ({ id, narration }) => ({
                url: `/api/finance/income/${id}/reverse`,
                method: "POST",
                body: { narration },
            }),
            invalidatesTags: [
                "FinanceIncome",
                "FinanceJournals",
                "FinanceBankTransactions",
                "FinanceSummary",
                "FinanceAccounts",
            ],
        }),

        // Expenses
        getFinanceExpenses: builder.query<
            FinancePaged<FinanceExpense>,
            FinanceExpenseQuery | void
        >({
            query: (params) =>
                `/api/finance/expenses${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceExpenses"],
        }),

        getFinanceExpenseById: builder.query<
            ApiResponse<
                FinanceExpense & {
                    category: {
                        id: string;
                        name: string;
                        kind: string;
                    } | null;
                    bankAccount: FinanceBankAccount | null;
                }
            >,
            string
        >({
            query: (id) => `/api/finance/expenses/${id}`,
            providesTags: ["FinanceExpenses"],
        }),

        createFinanceExpense: builder.mutation<
            ApiResponse<FinanceExpense>,
            CreateFinanceExpenseBody
        >({
            query: (body) => ({
                url: "/api/finance/expenses",
                method: "POST",
                body,
            }),
            invalidatesTags: ["FinanceExpenses", "FinanceSummary"],
        }),

        updateFinanceExpense: builder.mutation<
            ApiResponse<FinanceExpense>,
            { id: string; body: Partial<CreateFinanceExpenseBody> }
        >({
            query: ({ id, body }) => ({
                url: `/api/finance/expenses/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["FinanceExpenses", "FinanceSummary"],
        }),

        approveFinanceExpense: builder.mutation<
            ApiResponse<FinanceExpense>,
            string
        >({
            query: (id) => ({
                url: `/api/finance/expenses/${id}/approve`,
                method: "POST",
            }),
            invalidatesTags: ["FinanceExpenses", "FinanceSummary"],
        }),

        rejectFinanceExpense: builder.mutation<
            ApiResponse<FinanceExpense>,
            { id: string; reason?: string }
        >({
            query: ({ id, reason }) => ({
                url: `/api/finance/expenses/${id}/reject`,
                method: "POST",
                body: { reason },
            }),
            invalidatesTags: ["FinanceExpenses", "FinanceSummary"],
        }),

        postFinanceExpense: builder.mutation<
            ApiResponse<unknown>,
            string
        >({
            query: (id) => ({
                url: `/api/finance/expenses/${id}/post`,
                method: "POST",
            }),
            invalidatesTags: [
                "FinanceExpenses",
                "FinanceJournals",
                "FinanceBankTransactions",
                "FinanceSummary",
                "FinanceAccounts",
            ],
        }),

        reverseFinanceExpense: builder.mutation<
            ApiResponse<unknown>,
            { id: string; narration?: string }
        >({
            query: ({ id, narration }) => ({
                url: `/api/finance/expenses/${id}/reverse`,
                method: "POST",
                body: { narration },
            }),
            invalidatesTags: [
                "FinanceExpenses",
                "FinanceJournals",
                "FinanceBankTransactions",
                "FinanceSummary",
                "FinanceAccounts",
            ],
        }),

        // Journals
        getFinanceJournals: builder.query<
            FinancePaged<FinanceJournal>,
            FinanceJournalQuery | void
        >({
            query: (params) =>
                `/api/finance/journals${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceJournals"],
        }),

        getFinanceJournalById: builder.query<
            ApiResponse<FinanceJournal>,
            string
        >({
            query: (id) => `/api/finance/journals/${id}`,
            providesTags: ["FinanceJournals"],
        }),

        createFinanceJournal: builder.mutation<
            ApiResponse<unknown>,
            CreateFinanceJournalBody
        >({
            query: (body) => ({
                url: "/api/finance/journals",
                method: "POST",
                body,
            }),
            invalidatesTags: [
                "FinanceJournals",
                "FinanceSummary",
                "FinanceAccounts",
            ],
        }),

        reverseFinanceJournal: builder.mutation<
            ApiResponse<unknown>,
            { id: string; narration?: string; entryDate?: string }
        >({
            query: ({ id, narration, entryDate }) => ({
                url: `/api/finance/journals/${id}/reverse`,
                method: "POST",
                body: { narration, entryDate },
            }),
            invalidatesTags: [
                "FinanceJournals",
                "FinanceSummary",
                "FinanceAccounts",
            ],
        }),

        // Bank accounts
        getFinanceBankAccounts: builder.query<
            FinancePaged<FinanceBankAccount>,
            FinanceBankAccountQuery | void
        >({
            query: (params) =>
                `/api/finance/bank-accounts${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceBankAccounts"],
        }),

        getFinanceBankAccountById: builder.query<
            ApiResponse<FinanceBankAccount>,
            string
        >({
            query: (id) => `/api/finance/bank-accounts/${id}`,
            providesTags: ["FinanceBankAccounts"],
        }),

        createFinanceBankAccount: builder.mutation<
            ApiResponse<FinanceBankAccount>,
            CreateFinanceBankAccountBody
        >({
            query: (body) => ({
                url: "/api/finance/bank-accounts",
                method: "POST",
                body,
            }),
            invalidatesTags: [
                "FinanceBankAccounts",
                "FinanceAccounts",
                "FinanceSummary",
            ],
        }),

        updateFinanceBankAccount: builder.mutation<
            ApiResponse<FinanceBankAccount>,
            {
                id: string;
                body: Partial<CreateFinanceBankAccountBody> & {
                    isActive?: boolean;
                };
            }
        >({
            query: ({ id, body }) => ({
                url: `/api/finance/bank-accounts/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["FinanceBankAccounts", "FinanceSummary"],
        }),

        updateFinanceBankAccountStatus: builder.mutation<
            ApiResponse<FinanceBankAccount>,
            { id: string; isActive: boolean }
        >({
            query: ({ id, isActive }) => ({
                url: `/api/finance/bank-accounts/${id}/status`,
                method: "PATCH",
                body: { isActive },
            }),
            invalidatesTags: ["FinanceBankAccounts", "FinanceSummary"],
        }),

        // Bank transactions
        getFinanceBankTransactions: builder.query<
            FinancePaged<FinanceBankTransaction>,
            FinanceBankTransactionQuery | void
        >({
            query: (params) =>
                `/api/finance/bank-transactions${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceBankTransactions"],
        }),

        createFinanceBankTransaction: builder.mutation<
            ApiResponse<FinanceBankTransaction>,
            CreateFinanceBankTransactionBody
        >({
            query: (body) => ({
                url: "/api/finance/bank-transactions",
                method: "POST",
                body,
            }),
            invalidatesTags: [
                "FinanceBankTransactions",
                "FinanceSummary",
            ],
        }),

        // Reconciliations
        getFinanceReconciliations: builder.query<
            FinancePaged<FinanceReconciliation>,
            FinanceReconciliationQuery | void
        >({
            query: (params) =>
                `/api/finance/reconciliations${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceReconciliations"],
        }),

        getFinanceReconciliationById: builder.query<
            ApiResponse<FinanceReconciliation>,
            string
        >({
            query: (id) => `/api/finance/reconciliations/${id}`,
            providesTags: ["FinanceReconciliations"],
        }),

        createFinanceReconciliation: builder.mutation<
            ApiResponse<{
                reconciliation: FinanceReconciliation;
                linkedTransactions: number;
            }>,
            CreateFinanceReconciliationBody
        >({
            query: (body) => ({
                url: "/api/finance/reconciliations",
                method: "POST",
                body,
            }),
            invalidatesTags: [
                "FinanceReconciliations",
                "FinanceBankTransactions",
            ],
        }),

        // Fee collections
        getFinanceFeeCollections: builder.query<
            FinancePaged<FinanceFeeCollection>,
            FinanceFeeCollectionQuery | void
        >({
            query: (params) =>
                `/api/finance/fee-collections${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceFeeCollections"],
        }),

        postFinanceFeeCollections: builder.mutation<
            ApiResponse<{
                postedCount: number;
                alreadyPostedCount: number;
                posted: Array<{
                    paymentId: string;
                    journalId: string;
                    voucherNumber: string;
                }>;
                skippedPaymentIds: string[];
            }>,
            { paymentIds: string[] }
        >({
            query: (body) => ({
                url: "/api/finance/fee-collections/post",
                method: "POST",
                body,
            }),
            invalidatesTags: [
                "FinanceFeeCollections",
                "FinanceJournals",
                "FinanceBankTransactions",
                "FinanceSummary",
                "FinanceAccounts",
            ],
        }),

        // Reports
        getFinanceSummary: builder.query<
            ApiResponse<FinanceSummary>,
            FinancePeriodQuery | void
        >({
            query: (params) =>
                `/api/finance/reports/summary${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceSummary"],
        }),

        getFinanceTrialBalance: builder.query<
            ApiResponse<FinanceTrialBalance>,
            FinancePeriodQuery | void
        >({
            query: (params) =>
                `/api/finance/reports/trial-balance${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceSummary"],
        }),

        getFinanceAuditLog: builder.query<
            FinancePaged<FinanceAuditLog>,
            FinanceAuditQuery | void
        >({
            query: (params) =>
                `/api/finance/audit${buildQueryString(
                    params as
                        | Record<string, string | number | boolean | undefined>
                        | undefined
                )}`,
            providesTags: ["FinanceAudit"],
        }),
    }),
});

// --------------------------------------------------
// School API Hooks
// --------------------------------------------------

export const {
    useGetHealthQuery,

    // Dashboard
    useGetDashboardQuery,

    // School branding / gallery
    useGetSchoolProfileQuery,
    useGetSchoolGalleryQuery,
    useUploadSchoolProfilePhotoMutation,
    useUploadSchoolGalleryImagesMutation,
    useDeleteSchoolGalleryImageMutation,

    // Students
    useGetStudentsQuery,
    useCreateStudentMutation,
    useUpdateStudentMutation,
    useDeleteStudentMutation,

    // Classes
    useGetClassesQuery,

    // Sections
    useGetSectionsQuery,

    // Teachers
    useGetTeachersQuery,
    useGetTeacherByIdQuery,
    useCreateTeacherMutation,
    useUpdateTeacherMutation,

    // Attendance
    useCreateAttendanceMutation,
    useGetAttendanceByDateQuery,
    useGetStudentAttendanceQuery,
    useUpdateAttendanceMutation,

    // Fees
    useGetFeeStructuresQuery,
    useGetStudentFeeAssignmentsQuery,
    useCreateStudentFeeAssignmentMutation,

    useGetStudentFeePaymentsQuery,
    useCreateStudentFeePaymentMutation,

    // Exams
    useGetExamsQuery,
    useGetExamOptionsQuery,
    useGetExamResultsQuery,
    useCreateExamMutation,
    useUpdateExamMutation,
    useDeleteExamMutation,
    useSaveExamMarksMutation,
    useCreateSubjectMutation,

    // Homework
    useGetHomeworkQuery,
    useGetHomeworkOptionsQuery,
    useGetHomeworkByIdQuery,
    useCreateHomeworkMutation,
    useUpdateHomeworkMutation,
    useDeleteHomeworkMutation,

    // Timetable
    useGetTimetableQuery,
    useGetTimetableOptionsQuery,
    useGetTimetableEntryByIdQuery,
    useCreateTimetableEntryMutation,
    useUpdateTimetableEntryMutation,
    useDeleteTimetableEntryMutation,

    // Finance
    useSetupFinanceMutation,
    useGetFinanceAccountsQuery,
    useGetFinanceAccountByIdQuery,
    useCreateFinanceAccountMutation,
    useUpdateFinanceAccountMutation,
    useUpdateFinanceAccountStatusMutation,
    useDeleteFinanceAccountMutation,
    useGetFinanceCategoriesQuery,
    useCreateFinanceCategoryMutation,
    useUpdateFinanceCategoryMutation,
    useUpdateFinanceCategoryStatusMutation,
    useDeleteFinanceCategoryMutation,
    useGetFinanceIncomeQuery,
    useGetFinanceIncomeByIdQuery,
    useCreateFinanceIncomeMutation,
    useUpdateFinanceIncomeMutation,
    useReverseFinanceIncomeMutation,
    useGetFinanceExpensesQuery,
    useGetFinanceExpenseByIdQuery,
    useCreateFinanceExpenseMutation,
    useUpdateFinanceExpenseMutation,
    useApproveFinanceExpenseMutation,
    useRejectFinanceExpenseMutation,
    usePostFinanceExpenseMutation,
    useReverseFinanceExpenseMutation,
    useGetFinanceJournalsQuery,
    useGetFinanceJournalByIdQuery,
    useCreateFinanceJournalMutation,
    useReverseFinanceJournalMutation,
    useGetFinanceBankAccountsQuery,
    useGetFinanceBankAccountByIdQuery,
    useCreateFinanceBankAccountMutation,
    useUpdateFinanceBankAccountMutation,
    useUpdateFinanceBankAccountStatusMutation,
    useGetFinanceBankTransactionsQuery,
    useCreateFinanceBankTransactionMutation,
    useGetFinanceReconciliationsQuery,
    useGetFinanceReconciliationByIdQuery,
    useCreateFinanceReconciliationMutation,
    useGetFinanceFeeCollectionsQuery,
    usePostFinanceFeeCollectionsMutation,
    useGetFinanceSummaryQuery,
    useGetFinanceTrialBalanceQuery,
    useGetFinanceAuditLogQuery,
} = api;

// --------------------------------------------------
// Super Admin API
// Uses platformAccessToken only
// --------------------------------------------------

export const superAdminApi = createApi({
    reducerPath: "superAdminApi",

    baseQuery: fetchBaseQuery({
        baseUrl: API_BASE_URL,

        prepareHeaders: (headers) => {
            if (typeof window !== "undefined") {
                const token = localStorage.getItem("platformAccessToken");

                if (token) {
                    headers.set("authorization", `Bearer ${token}`);
                }
            }

            return headers;
        },
    }),

    tagTypes: ["SuperAdmin", "Schools"],

    endpoints: (builder) => ({
        getPlatformOverview: builder.query<
            SchoolOverview,
            void
        >({
            query: () => "/api/super-admin/overview",
            transformResponse: (response: {
                success: boolean;
                data: SchoolOverview;
            }) => response.data,
            providesTags: ["SuperAdmin"],
        }),
        getSchools: builder.query<SchoolSummary[], void>({
            query: () => "/api/super-admin/schools",
            transformResponse: (response: {
                success: boolean;
                data: SchoolSummary[];
            }) => response.data,
            providesTags: ["Schools"],
        }),
        createSchool: builder.mutation<
            ApiResponse<{
                tenant: Pick<
                    SchoolSummary,
                    "id" | "schoolName" | "slug" | "email" | "isActive"
                >;
                user: {
                    id: string;
                    name: string;
                    email: string;
                };
            }>,
            CreateSchoolPayload
        >({
            query: (body) => ({
                url: "/api/super-admin/schools",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Schools"],
        }),
        getSchoolById: builder.query<SchoolSummary, string>({
            query: (id) => `/api/super-admin/schools/${id}`,
            transformResponse: (response: {
                success: boolean;
                data: SchoolSummary;
            }) => response.data,
        }),
        updateSchool: builder.mutation<
            ApiResponse<SchoolSummary>,
            { id: string; body: Partial<SchoolSummary> }
        >({
            query: ({ id, body }) => ({
                url: `/api/super-admin/schools/${id}`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["Schools"],
        }),
        getSchoolAccounts: builder.query<SchoolAccount[], string>({
            query: (schoolId) =>
                `/api/super-admin/schools/${schoolId}/accounts`,
            transformResponse: (response: {
                success: boolean;
                data: SchoolAccount[];
            }) => response.data,
            providesTags: ["Schools"],
        }),
        createSchoolAccount: builder.mutation<
            ApiResponse<{
                userId: string;
                name: string;
                email: string;
                role: SchoolAccountRole;
                tenantId: string;
                tenantSlug: string;
                created: boolean;
            }>,
            CreateSchoolAccountPayload
        >({
            query: ({ schoolId, ...body }) => ({
                url: `/api/super-admin/schools/${schoolId}/accounts`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Schools"],
        }),
        resetSchoolAccountPassword: builder.mutation<
            ApiResponse<{ id: string; email: string }>,
            ResetSchoolAccountPasswordPayload
        >({
            query: ({ schoolId, userId, password }) => ({
                url: `/api/super-admin/schools/${schoolId}/accounts/${userId}/reset-password`,
                method: "POST",
                body: { password },
            }),
            invalidatesTags: ["Schools"],
        }),
    })
});

// --------------------------------------------------
// Super Admin Hooks
// --------------------------------------------------
export const {
    useGetPlatformOverviewQuery,
    useGetSchoolsQuery,
    useGetSchoolByIdQuery,
    useCreateSchoolMutation,
    useUpdateSchoolMutation,
    useGetSchoolAccountsQuery,
    useCreateSchoolAccountMutation,
    useResetSchoolAccountPasswordMutation,
} = superAdminApi;
