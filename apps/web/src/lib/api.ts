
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
    params?: Record<string, string | undefined>
): string => {
    if (!params) return "";

    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== "") {
            searchParams.set(key, value);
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
// School API
// --------------------------------------------------

export const api = createApi({
    reducerPath: "api",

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
        }),

        // School branding / gallery
        getSchoolProfile: builder.query<
            ApiResponse<SchoolProfile>,
            void
        >({
            query: () => "/api/school/profile",
            providesTags: ["School"],
        }),

        getSchoolGallery: builder.query<
            ApiResponse<SchoolGalleryData>,
            void
        >({
            query: () => "/api/school/gallery",
            providesTags: ["SchoolGallery"],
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
} = superAdminApi;
