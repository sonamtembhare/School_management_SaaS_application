
import { Router } from "express";

import {
    createTeacher,
    getTeachers,
    getTeacherById,
    updateTeacher,
    deleteTeacher,
} from "../controllers/teacher.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";

const router = Router();

router.use(authMiddleware);

router.post(
    "/",
    authorizePermissions("teacher:create"),
    createTeacher
);

router.get(
    "/",
    authorizePermissions("teacher:read"),
    getTeachers
);

router.get(
    "/:id",
    authorizePermissions("teacher:read"),
    getTeacherById
);

router.put(
    "/:id",
    authorizePermissions("teacher:update"),
    updateTeacher
);

router.delete(
    "/:id",
    authorizePermissions("teacher:delete"),
    deleteTeacher
);

export default router;
