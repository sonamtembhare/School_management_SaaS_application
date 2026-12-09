import { Router } from "express";

import {
    createHomework,
    deleteHomework,
    getHomework,
    getHomeworkById,
    getHomeworkOptions,
    updateHomework,
} from "../controllers/homework.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";
import {
    validate,
    validateParams,
    validateQuery,
} from "../middleware/validate.middleware.js";
import {
    createHomeworkSchema,
    homeworkIdParamSchema,
    homeworkListQuerySchema,
    updateHomeworkSchema,
} from "../validators/homework.validator.js";

const router = Router();

router.use(authMiddleware);

router.get(
    "/options",
    authorizePermissions("homework:read"),
    getHomeworkOptions
);

router.get(
    "/",
    authorizePermissions("homework:read"),
    validateQuery(homeworkListQuerySchema),
    getHomework
);

router.post(
    "/",
    authorizePermissions("homework:create"),
    validate(createHomeworkSchema),
    createHomework
);

router.get(
    "/:id",
    authorizePermissions("homework:read"),
    validateParams(homeworkIdParamSchema),
    getHomeworkById
);

router.put(
    "/:id",
    authorizePermissions("homework:update"),
    validateParams(homeworkIdParamSchema),
    validate(updateHomeworkSchema),
    updateHomework
);

router.delete(
    "/:id",
    authorizePermissions("homework:delete"),
    validateParams(homeworkIdParamSchema),
    deleteHomework
);

export default router;
