import { Router } from "express";

import {
    createExam,
    createSubject,
    deleteExam,
    getExamById,
    getExamOptions,
    getExamResults,
    getExams,
    saveExamMarks,
    updateExam,
} from "../controllers/exam.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
    createExamSchema,
    createSubjectSchema,
    saveMarksSchema,
    updateExamSchema,
} from "../validators/exam.validator.js";

const router = Router();

router.use(authMiddleware);

router.get(
    "/options",
    authorizePermissions("exam:read"),
    getExamOptions
);

router.post(
    "/subjects",
    authorizePermissions("exam:create"),
    validate(createSubjectSchema),
    createSubject
);

router.get(
    "/",
    authorizePermissions("exam:read"),
    getExams
);

router.post(
    "/",
    authorizePermissions("exam:create"),
    validate(createExamSchema),
    createExam
);

router.get(
    "/:id/results",
    authorizePermissions("exam:read"),
    getExamResults
);

router.put(
    "/:id/marks",
    authorizePermissions("exam:update"),
    validate(saveMarksSchema),
    saveExamMarks
);

router.get(
    "/:id",
    authorizePermissions("exam:read"),
    getExamById
);

router.put(
    "/:id",
    authorizePermissions("exam:update"),
    validate(updateExamSchema),
    updateExam
);

router.delete(
    "/:id",
    authorizePermissions("exam:delete"),
    deleteExam
);

export default router;
