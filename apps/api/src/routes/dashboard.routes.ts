import { Router } from "express";

import { getDashboard } from "../controllers/dashboard.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get(
    "/",
    authorizePermissions(
        "student:read",
        "teacher:read",
        "class:read",
        "attendance:read",
        "fee:read",
        "exam:read",
        "homework:read"
    ),
    getDashboard
);

export default router;
