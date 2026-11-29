
import { Router } from "express";

import {
    createAttendance,
    getAttendanceByDate,
    getStudentAttendance,
    updateAttendance,
} from "../controllers/attendance.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

import {
    createAttendanceSchema,
    updateAttendanceSchema,
} from "../validators/attendance.validator.js";

const router = Router();

router.use(authMiddleware);

router.post(
    "/",
    authorizePermissions("attendance:create"),
    validate(createAttendanceSchema),
    createAttendance
);

router.get(
    "/date",
    authorizePermissions("attendance:read"),
    getAttendanceByDate
);

router.get(
    "/student/:studentId",
    authorizePermissions("attendance:read"),
    getStudentAttendance
);

router.put(
    "/:id",
    authorizePermissions("attendance:update"),
    validate(updateAttendanceSchema),
    updateAttendance
);

export default router;
