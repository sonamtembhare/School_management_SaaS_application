
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const api = createApi({
    reducerPath: "api",
    baseQuery: fetchBaseQuery({
        baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000",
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
    ],
    endpoints: (builder) => ({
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
            query: (classId) => `/api/sections?classId=${classId}`,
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
            query: (date) => `/api/attendance/date?date=${date}`,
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
        getFeeStructures: builder.query<any, void>({
            query: () => "/api/fees/structures",
        }),
        // Student Fees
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
    }),
});

export const {
    useGetHealthQuery,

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

    // Student Fees
    useGetFeeStructuresQuery,
    useGetStudentFeeAssignmentsQuery,
    useCreateStudentFeeAssignmentMutation,
} = api;
