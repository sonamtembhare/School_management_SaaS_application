
import { Router } from "express";

import {
    createStudent,
    getStudents,
    getStudentById,
    updateStudent,
    deleteStudent,
} from "../controllers/student.controller.js";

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

// Delete student
router.delete(
    "/:id",
    authorizePermissions("student:delete"),
    deleteStudent
);

export default router;
