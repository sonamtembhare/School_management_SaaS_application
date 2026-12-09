import { z } from "zod";

const examDateSchema = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Exam date must use YYYY-MM-DD format")
    .refine((value) => {
        const parsed = new Date(`${value}T00:00:00.000Z`);

        return (
            !Number.isNaN(parsed.getTime()) &&
            parsed.toISOString().slice(0, 10) === value
        );
    }, "Exam date is invalid");

const marksNumberSchema = z.coerce
    .number()
    .finite("Marks must be a number")
    .min(0, "Marks cannot be negative")
    .max(9999.99, "Marks cannot exceed 9999.99");

const examBaseSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Exam name is required")
        .max(150, "Exam name must be 150 characters or fewer"),

    academicSessionId: z.string().uuid("Invalid academic session ID"),

    classId: z.string().uuid("Invalid class ID"),

    subjectId: z.string().uuid("Invalid subject ID"),

    examDate: examDateSchema,

    maxMarks: z.coerce
        .number()
        .finite("Maximum marks must be a number")
        .positive("Maximum marks must be greater than zero")
        .max(9999.99, "Maximum marks cannot exceed 9999.99"),

    passingMarks: marksNumberSchema,

    description: z
        .string()
        .trim()
        .max(2000, "Description must be 2000 characters or fewer")
        .optional()
        .nullable(),

    status: z.enum(["upcoming", "ongoing", "completed"]).optional(),
});

export const createExamSchema = examBaseSchema.superRefine(
    (data, context) => {
        if (data.passingMarks > data.maxMarks) {
            context.addIssue({
                code: "custom",
                path: ["passingMarks"],
                message:
                    "Passing marks cannot exceed maximum marks",
            });
        }
    }
);

export const updateExamSchema = examBaseSchema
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
            data.maxMarks !== undefined &&
            data.passingMarks !== undefined &&
            data.passingMarks > data.maxMarks
        ) {
            context.addIssue({
                code: "custom",
                path: ["passingMarks"],
                message:
                    "Passing marks cannot exceed maximum marks",
            });
        }
    });

export const createSubjectSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Subject name is required")
        .max(150, "Subject name must be 150 characters or fewer"),

    code: z
        .string()
        .trim()
        .max(50, "Subject code must be 50 characters or fewer")
        .optional()
        .nullable(),

    description: z
        .string()
        .trim()
        .max(1000, "Description must be 1000 characters or fewer")
        .optional()
        .nullable(),
});

export const saveMarksSchema = z.object({
    marks: z
        .array(
            z.object({
                studentId: z.string().uuid("Invalid student ID"),

                obtainedMarks: marksNumberSchema,

                remarks: z
                    .string()
                    .trim()
                    .max(1000, "Remarks must be 1000 characters or fewer")
                    .optional()
                    .nullable(),
            })
        )
        .min(1, "At least one marks entry is required")
        .max(1000, "Too many marks entries in one request"),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
export type UpdateExamInput = z.infer<typeof updateExamSchema>;
export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type SaveMarksInput = z.infer<typeof saveMarksSchema>;
