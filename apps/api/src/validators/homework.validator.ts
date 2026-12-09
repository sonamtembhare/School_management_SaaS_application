import { z } from "zod";

const dateSchema = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
    .refine((value) => {
        const parsed = new Date(`${value}T00:00:00.000Z`);

        return (
            !Number.isNaN(parsed.getTime()) &&
            parsed.toISOString().slice(0, 10) === value
        );
    }, "Date is invalid");

const attachmentUrlSchema = z.preprocess(
    (value) =>
        typeof value === "string" && value.trim() === ""
            ? null
            : value,
    z
        .string()
        .trim()
        .max(2048, "Attachment URL must be 2048 characters or fewer")
        .refine((value) => {
            try {
                const url = new URL(value);

                return url.protocol === "http:" || url.protocol === "https:";
            } catch {
                return false;
            }
        }, "Attachment URL must be a valid http(s) URL")
        .nullable()
).optional();

const homeworkBaseSchema = z.object({
    academicSessionId: z
        .string()
        .uuid("Invalid academic session ID"),

    classId: z.string().uuid("Invalid class ID"),

    sectionId: z.string().uuid("Invalid section ID"),

    subjectId: z.string().uuid("Invalid subject ID"),

    assignedBy: z
        .string({
            error:
                "Assigned employee is required. Select a valid employee for this school.",
        })
        .uuid("Invalid assigned employee ID"),

    title: z
        .string()
        .trim()
        .min(1, "Homework title is required")
        .max(255, "Homework title must be 255 characters or fewer"),

    description: z
        .string()
        .trim()
        .max(5000, "Description must be 5000 characters or fewer")
        .optional()
        .nullable(),

    assignedDate: dateSchema,

    dueDate: dateSchema,

    attachmentUrl: attachmentUrlSchema,

    status: z.enum(["draft", "published"]).optional(),
});

export const createHomeworkSchema = homeworkBaseSchema.superRefine(
    (data, context) => {
        if (data.dueDate < data.assignedDate) {
            context.addIssue({
                code: "custom",
                path: ["dueDate"],
                message:
                    "Due date cannot be before the assigned date",
            });
        }
    }
);

export const updateHomeworkSchema = homeworkBaseSchema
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
            data.assignedDate !== undefined &&
            data.dueDate !== undefined &&
            data.dueDate < data.assignedDate
        ) {
            context.addIssue({
                code: "custom",
                path: ["dueDate"],
                message:
                    "Due date cannot be before the assigned date",
            });
        }
    });

export const homeworkListQuerySchema = z.object({
    classId: z.string().uuid("Invalid class ID").optional(),
    sectionId: z.string().uuid("Invalid section ID").optional(),
    subjectId: z.string().uuid("Invalid subject ID").optional(),
    date: dateSchema.optional(),
});

export const homeworkIdParamSchema = z.object({
    id: z.string().uuid("Valid homework ID is required"),
});

export type CreateHomeworkInput = z.infer<typeof createHomeworkSchema>;
export type UpdateHomeworkInput = z.infer<typeof updateHomeworkSchema>;
export type HomeworkListQuery = z.infer<typeof homeworkListQuerySchema>;
