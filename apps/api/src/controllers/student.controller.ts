
import type { Request, Response } from "express";
import { and, eq } from "drizzle-orm";

import {
    students,
    studentEnrollments,
    classes,
    sections,
    academicSessions,
} from "@school-saas/database";
import {
    uploadStudentDocument,
    deleteStudentDocument,
    getStudentDocumentUrl,

} from "../services/storage.service.js";
import { getDatabase } from "../config/db.js";

export async function createStudent(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();

        const {
            admissionNumber,
            firstName,
            lastName,
            dateOfBirth,
            gender,
            bloodGroup,
            address,
            admissionDate,
            classId,
            sectionId,
        } = req.body;

        const tenantId = req.user.tenantId;

        const result = await db.transaction(async (tx) => {
            const [selectedClass] = await tx
                .select({ id: classes.id })
                .from(classes)
                .where(
                    and(
                        eq(classes.id, classId),
                        eq(classes.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!selectedClass) {
                throw new Error("CLASS_NOT_FOUND");
            }

            const [selectedSection] = await tx
                .select({
                    id: sections.id,
                    classId: sections.classId,
                    academicSessionId: sections.academicSessionId,
                })
                .from(sections)
                .where(
                    and(
                        eq(sections.id, sectionId),
                        eq(sections.classId, classId),
                        eq(sections.tenantId, tenantId)
                    )
                )
                .limit(1);

            if (!selectedSection) {
                throw new Error("SECTION_NOT_FOUND");
            }

            const [currentSession] = await tx
                .select({ id: academicSessions.id })
                .from(academicSessions)
                .where(
                    and(
                        eq(academicSessions.id, selectedSection.academicSessionId),
                        eq(academicSessions.tenantId, tenantId),
                        eq(academicSessions.isCurrent, true)
                    )
                )
                .limit(1);

            if (!currentSession) {
                throw new Error("CURRENT_SESSION_NOT_FOUND");
            }

            const [student] = await tx
                .insert(students)
                .values({
                    tenantId,
                    admissionNumber,
                    firstName,
                    lastName: lastName || null,
                    dateOfBirth: dateOfBirth || null,
                    gender: gender || null,
                    bloodGroup: bloodGroup || null,
                    address: address || null,
                    admissionDate,
                })
                .returning();

            await tx.insert(studentEnrollments).values({
                tenantId,
                studentId: student.id,
                academicSessionId: currentSession.id,
                classId,
                sectionId,
                enrollmentDate: admissionDate,
            });

            return student;
        });

        return res.status(201).json({
            success: true,
            message: "Student created successfully",
            data: result,
        });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === "CLASS_NOT_FOUND") {
                return res.status(404).json({
                    success: false,
                    message: "Class not found",
                });
            }

            if (error.message === "SECTION_NOT_FOUND") {
                return res.status(404).json({
                    success: false,
                    message: "Section does not belong to the selected class",
                });
            }

            if (error.message === "CURRENT_SESSION_NOT_FOUND") {
                return res.status(400).json({
                    success: false,
                    message: "No current academic session found for this section",
                });
            }
        }

        console.error("Create student error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create student",
        });
    }
}
export async function getStudents(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const db = getDatabase();

        const result = await db
            .select({
                id: students.id,
                admissionNumber: students.admissionNumber,
                firstName: students.firstName,
                lastName: students.lastName,
                dateOfBirth: students.dateOfBirth,
                gender: students.gender,
                bloodGroup: students.bloodGroup,
                address: students.address,
                admissionDate: students.admissionDate,
                isActive: students.isActive,
                aadhaarDocumentKey: students.aadhaarDocumentKey,
                birthCertificateKey: students.birthCertificateKey,
                studentPhotoKey: students.studentPhotoKey,
                createdAt: students.createdAt,
                className: classes.name,
                sectionName: sections.name,
            })
            .from(students)
            .leftJoin(
                studentEnrollments,
                and(
                    eq(studentEnrollments.studentId, students.id),
                    eq(studentEnrollments.tenantId, req.user.tenantId)
                )
            )
            .leftJoin(
                academicSessions,
                and(
                    eq(academicSessions.id, studentEnrollments.academicSessionId),
                    eq(academicSessions.isCurrent, true)
                )
            )
            .leftJoin(
                classes,
                and(
                    eq(classes.id, studentEnrollments.classId),
                    eq(classes.tenantId, req.user.tenantId),
                )
            )
            .leftJoin(
                sections,
                and(
                    eq(sections.id, studentEnrollments.sectionId),
                    eq(sections.tenantId, req.user.tenantId),
                )
            )
            .where(eq(students.tenantId, req.user.tenantId));

        console.log("GET STUDENTS RESULT:", result);

        return res.status(200).json({
            success: true,
            message: "Students fetched successfully",
            data: result,
        });
    } catch (error) {
        console.error("Get students error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch students",
        });
    }
}


export async function getStudentById(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const id = req.params.id;

        if (typeof id !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid student ID is required",
            });
        }

        const db = getDatabase();

        const [student] = await db
            .select()
            .from(students)
            .where(
                and(
                    eq(students.id, id),
                    eq(students.tenantId, req.user.tenantId)
                )
            )
            .limit(1);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Student fetched successfully",
            data: student,
        });
    } catch (error) {
        console.error("Get student error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch student",
        });
    }
}

export async function updateStudent(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const id = req.params.id;

        if (typeof id !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid student ID is required",
            });
        }

        const db = getDatabase();
        const tenantId = req.user.tenantId;

        const {
            admissionNumber,
            firstName,
            lastName,
            dateOfBirth,
            gender,
            bloodGroup,
            address,
            admissionDate,
            classId,
            sectionId,
        } = req.body;

        const [existingStudent] = await db
            .select({ id: students.id })
            .from(students)
            .where(
                and(
                    eq(students.id, id),
                    eq(students.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!existingStudent) {
            return res.status(404).json({
                success: false,
                message: "Student not found",
            });
        }

        const [updatedStudent] = await db
            .update(students)
            .set({
                ...(admissionNumber !== undefined && { admissionNumber }),
                ...(firstName !== undefined && { firstName }),
                ...(lastName !== undefined && { lastName }),
                ...(dateOfBirth !== undefined && { dateOfBirth }),
                ...(gender !== undefined && { gender }),
                ...(bloodGroup !== undefined && { bloodGroup }),
                ...(address !== undefined && { address }),
                ...(admissionDate !== undefined && { admissionDate }),
                updatedAt: new Date(),
            })
            .where(
                and(
                    eq(students.id, id),
                    eq(students.tenantId, tenantId)
                )
            )
            .returning();

        if (classId !== undefined || sectionId !== undefined) {
            const [currentSession] = await db
                .select({ id: academicSessions.id })
                .from(academicSessions)
                .where(
                    and(
                        eq(academicSessions.tenantId, tenantId),
                        eq(academicSessions.isCurrent, true)
                    )
                )
                .limit(1);

            if (!currentSession) {
                return res.status(400).json({
                    success: false,
                    message: "Current academic session not found",
                });
            }

            const [enrollment] = await db
                .select()
                .from(studentEnrollments)
                .where(
                    and(
                        eq(studentEnrollments.studentId, id),
                        eq(studentEnrollments.tenantId, tenantId),
                        eq(studentEnrollments.academicSessionId, currentSession.id)
                    )
                )
                .limit(1);

            if (!enrollment) {
                return res.status(404).json({
                    success: false,
                    message: "Student enrollment not found for current academic session",
                });
            }

            await db
                .update(studentEnrollments)
                .set({
                    ...(classId !== undefined && { classId }),
                    ...(sectionId !== undefined && { sectionId }),
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(studentEnrollments.id, enrollment.id),
                        eq(studentEnrollments.tenantId, tenantId)
                    )
                );
        }

        return res.status(200).json({
            success: true,
            message: "Student updated successfully",
            data: updatedStudent,
        });
    } catch (error) {
        console.error("Update student error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update student",
        });
    }
}

export async function deleteStudent(req: Request, res: Response) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const id = req.params.id;

        if (typeof id !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid student ID is required",
            });
        }

        const db = getDatabase();
        const tenantId = req.user.tenantId;

        const [existingStudent] = await db
            .select({ id: students.id })
            .from(students)
            .where(
                and(
                    eq(students.id, id),
                    eq(students.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!existingStudent) {
            return res.status(404).json({
                success: false,
                message: "Student not found",
            });
        }

        const [deletedStudent] = await db
            .delete(students)
            .where(
                and(
                    eq(students.id, id),
                    eq(students.tenantId, tenantId)
                )
            )
            .returning({ id: students.id });

        return res.status(200).json({
            success: true,
            message: "Student deleted successfully",
            data: deletedStudent,
        });
    } catch (error) {
        console.error("Delete student error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete student",
        });
    }
}

export async function uploadStudentDocumentsController(
    req: Request,
    res: Response
) {
    const uploadedKeys: string[] = [];

    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const id = req.params.id;

        if (typeof id !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid student ID is required",
            });
        }

        const db = getDatabase();
        const tenantId = req.user.tenantId;

        const [student] = await db
            .select()
            .from(students)
            .where(
                and(
                    eq(students.id, id),
                    eq(students.tenantId, tenantId)
                )
            )
            .limit(1);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found",
            });
        }

        const files = req.files as {
            [fieldname: string]: Express.Multer.File[];
        } | undefined;

        const aadhaarFile = files?.aadhaarDocument?.[0];
        const birthCertificateFile = files?.birthCertificate?.[0];
        const photoFile = files?.studentPhoto?.[0];

        if (!aadhaarFile && !birthCertificateFile && !photoFile) {
            return res.status(400).json({
                success: false,
                message: "At least one document is required",
            });
        }

        const newKeys: {
            aadhaarDocumentKey?: string;
            birthCertificateKey?: string;
            studentPhotoKey?: string;
        } = {};

        if (aadhaarFile) {
            newKeys.aadhaarDocumentKey = await uploadStudentDocument(
                id,
                "aadhaar",
                aadhaarFile
            );
            uploadedKeys.push(newKeys.aadhaarDocumentKey);
        }

        if (birthCertificateFile) {
            newKeys.birthCertificateKey = await uploadStudentDocument(
                id,
                "birth-certificate",
                birthCertificateFile
            );
            uploadedKeys.push(newKeys.birthCertificateKey);
        }

        if (photoFile) {
            newKeys.studentPhotoKey = await uploadStudentDocument(
                id,
                "photo",
                photoFile
            );
            uploadedKeys.push(newKeys.studentPhotoKey);
        }

        const [updatedStudent] = await db
            .update(students)
            .set({
                ...newKeys,
                updatedAt: new Date(),
            })
            .where(
                and(
                    eq(students.id, id),
                    eq(students.tenantId, tenantId)
                )
            )
            .returning({
                id: students.id,
                aadhaarDocumentKey: students.aadhaarDocumentKey,
                birthCertificateKey: students.birthCertificateKey,
                studentPhotoKey: students.studentPhotoKey,
            });

        const oldKeys = [
            aadhaarFile ? student.aadhaarDocumentKey : null,
            birthCertificateFile ? student.birthCertificateKey : null,
            photoFile ? student.studentPhotoKey : null,
        ];

        for (const oldKey of oldKeys) {
            if (oldKey) {
                try {
                    await deleteStudentDocument(oldKey);
                } catch (error) {
                    console.error("Old document cleanup error:", error);
                }
            }
        }

        return res.status(200).json({
            success: true,
            message: "Student documents uploaded successfully",
            data: updatedStudent,
        });
    } catch (error) {
        await Promise.all(
            uploadedKeys.map(async (key) => {
                try {
                    await deleteStudentDocument(key);
                } catch (cleanupError) {
                    console.error("Upload cleanup error:", cleanupError);
                }
            })
        );

        console.error("Student document upload error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to upload student documents",
        });
    }
}
export async function getStudentDocumentController(
    req: Request,
    res: Response
) {
    try {
        if (!req.user?.tenantId) {
            return res.status(403).json({
                success: false,
                message: "School tenant is required",
            });
        }

        const { id, documentType } = req.params;

        if (
            typeof id !== "string" ||
            typeof documentType !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request",
            });
        }

        const documentColumns = {
            aadhaar: students.aadhaarDocumentKey,
            "birth-certificate": students.birthCertificateKey,
            photo: students.studentPhotoKey,
        };

        if (!(documentType in documentColumns)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document type",
            });
        }

        const db = getDatabase();

        const [student] = await db
            .select({
                documentKey: documentColumns[
                    documentType as keyof typeof documentColumns
                ],
            })
            .from(students)
            .where(
                and(
                    eq(students.id, id),
                    eq(students.tenantId, req.user.tenantId)
                )
            )
            .limit(1);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found",
            });
        }

        if (!student.documentKey) {
            return res.status(404).json({
                success: false,
                message: "Document not found",
            });
        }

        const url = await getStudentDocumentUrl(student.documentKey);

        return res.status(200).json({
            success: true,
            message: "Document URL generated successfully",
            data: { url },
        });
    } catch (error) {
        console.error("Document viewing error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to generate document URL",
        });
    }
}
