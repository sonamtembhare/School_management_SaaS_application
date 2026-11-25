
import { z } from "zod";

export const createStudentSchema = z.object({
    admissionNumber: z.string().min(1, "Admission number is required"),

    firstName: z.string().min(2, "First name must be at least 2 characters"),

    lastName: z.string().min(1, "Last name is required"),

    dateOfBirth: z.string().optional(),

    gender: z.enum(["MALE", "FEMALE", "OTHER"]),

    bloodGroup: z.string().optional(),

    email: z.string().email("Invalid email address").optional(),

    phone: z.string().optional(),

    address: z.string().optional(),

    admissionDate: z.string().min(1, "Admission date is required"),

    classId: z.string().uuid("Invalid class ID"),

    sectionId: z.string().uuid("Invalid section ID"),
});

export const updateStudentSchema = createStudentSchema.partial();

export type CreateStudentInput = z.infer<typeof createStudentSchema>;

export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
