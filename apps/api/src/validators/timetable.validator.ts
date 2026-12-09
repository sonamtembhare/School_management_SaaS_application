import { z } from "zod";

export const weekdays = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
] as const;

const weekdaySchema = z.enum(weekdays);

const timeSchema = z
    .string()
    .trim()
    .regex(
        /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/,
        "Time must use HH:MM or HH:MM:SS format"
    )
    .transform((value) =>
        value.length === 5 ? `${value}:00` : value
    );

const roomSchema = z.preprocess(
    (value) =>
        typeof value === "string" && value.trim() === ""
            ? null
            : value,
    z
        .string()
        .trim()
        .max(100, "Room must be 100 characters or fewer")
        .nullable()
).optional();

const timetableBaseSchema = z.object({
    academicSessionId: z
        .string()
        .uuid("Invalid academic session ID"),

    classId: z.string().uuid("Invalid class ID"),

    sectionId: z.string().uuid("Invalid section ID"),

    subjectId: z.string().uuid("Invalid subject ID"),

    teacherId: z.string().uuid("Invalid teacher ID"),

    weekday: weekdaySchema,

    startTime: timeSchema,

    endTime: timeSchema,

    room: roomSchema,

    status: z.enum(["active", "inactive"]).optional(),
});

export const createTimetableEntrySchema =
    timetableBaseSchema.superRefine((data, context) => {
        if (data.startTime >= data.endTime) {
            context.addIssue({
                code: "custom",
                path: ["endTime"],
                message: "End time must be after start time",
            });
        }
    });

export const updateTimetableEntrySchema = timetableBaseSchema
    .partial()
    .superRefine((data, context) => {
        if (Object.keys(data).length === 0) {
            context.addIssue({
                code: "custom",
                path: [],
                message: "At least one field is required",
            });
        }

        if (
            data.startTime !== undefined &&
            data.endTime !== undefined &&
            data.startTime >= data.endTime
        ) {
            context.addIssue({
                code: "custom",
                path: ["endTime"],
                message: "End time must be after start time",
            });
        }
    });

export const timetableListQuerySchema = z.object({
    academicSessionId: z
        .string()
        .uuid("Invalid academic session ID")
        .optional(),

    classId: z.string().uuid("Invalid class ID").optional(),

    sectionId: z.string().uuid("Invalid section ID").optional(),

    teacherId: z.string().uuid("Invalid teacher ID").optional(),

    subjectId: z.string().uuid("Invalid subject ID").optional(),

    weekday: weekdaySchema.optional(),

    status: z.enum(["active", "inactive"]).optional(),
});

export const timetableIdParamSchema = z.object({
    id: z.string().uuid("Valid timetable entry ID is required"),
});

export type CreateTimetableEntryInput = z.infer<
    typeof createTimetableEntrySchema
>;

export type UpdateTimetableEntryInput = z.infer<
    typeof updateTimetableEntrySchema
>;

export type TimetableListQuery = z.infer<
    typeof timetableListQuerySchema
>;
