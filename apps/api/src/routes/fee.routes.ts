
import { Router } from "express";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";
import {
    getFeeStructures,
    createFeeStructure,
} from "../controllers/fee.controller.js";

const router = Router();

router.use(authMiddleware);

router.get(
    "/structures",
    authorizePermissions("fee:read"),
    getFeeStructures
);

router.post(
    "/structures",
    authorizePermissions("fee:create"),
    createFeeStructure
);

export default router;
