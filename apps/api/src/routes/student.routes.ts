
import { Router } from "express";

import {
    createStudent,
    getStudents,
    getStudentById,
    updateStudent,
    deleteStudent,
    uploadStudentDocumentsController,
    getStudentDocumentController,

} from "../controllers/student.controller.js";
import { uploadStudentDocuments } from "../middleware/upload.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
    createStudentSchema,
    updateStudentSchema,
} from "../validators/student.validator.js";

const router = Router();

router.use(authMiddleware);

// Create student
router.post(
    "/",
    authorizePermissions("student:create"),
    validate(createStudentSchema),
    createStudent
);

// Get all students
router.get(
    "/",
    authorizePermissions("student:read"),
    getStudents
);
router.post(
    "/:id/documents",
    authorizePermissions("student:update"),
    uploadStudentDocuments,
    uploadStudentDocumentsController
);
// Get student by ID
router.get(
    "/:id",
    authorizePermissions("student:read"),
    getStudentById
);

// Update student
router.put(
    "/:id",
    authorizePermissions("student:update"),
    validate(updateStudentSchema),
    updateStudent
);
router.get(
    "/:id/documents/:documentType",
    authorizePermissions("student:read"),
    getStudentDocumentController
);

// Delete student
router.delete(
    "/:id",
    authorizePermissions("student:delete"),
    deleteStudent
);

export default router;
