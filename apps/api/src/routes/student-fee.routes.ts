import { Router } from "express";

import { authMiddleware } from "../middleware/auth.middleware.js";
import {
    authorizeAnyPermissions,
    authorizePermissions,
} from "../middleware/permission.middleware.js";
import {
    getStudentFeeAssignments,
    createStudentFeeAssignment,
    collectStudentFeePayment,
    getStudentFeePayments,
} from "../controllers/student-fee.controller.js";

const router = Router();

router.use(authMiddleware);

router.get(
    "/payments",
    authorizePermissions("fee:read"),
    getStudentFeePayments
);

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

router.post(
    "/:id/payments",
    authorizeAnyPermissions("fee:collect", "fee:create"),
    collectStudentFeePayment
);

export default router;