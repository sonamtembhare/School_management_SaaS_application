
import { z } from "zod";

export const createAttendanceSchema = z.object({
    enrollmentId: z.string().uuid("Invalid enrollment ID"),

    attendanceDate: z.string().min(1, "Attendance date is required"),

    status: z.enum(["PRESENT", "ABSENT", "LATE", "HALF_DAY"]),

    remarks: z.string().optional(),
});

export const updateAttendanceSchema = z.object({
    status: z.enum(["PRESENT", "ABSENT", "LATE", "HALF_DAY"]).optional(),

    remarks: z.string().optional(),
});

export type CreateAttendanceInput = z.infer<typeof createAttendanceSchema>;

export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>;
