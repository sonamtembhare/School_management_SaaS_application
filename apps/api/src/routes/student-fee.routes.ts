import { Router } from "express";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";
import {
    getStudentFeeAssignments,
    createStudentFeeAssignment,
} from "../controllers/student-fee.controller.js";

const router = Router();

router.use(authMiddleware);

router.get(
    "/",
    authorizePermissions("fee:read"),
    getStudentFeeAssignments
);

router.post(
    "/",
    authorizePermissions("fee:create"),
    createStudentFeeAssignment
);

export default router;