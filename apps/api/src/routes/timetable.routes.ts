import { Router } from "express";

import {
    createTimetableEntry,
    deleteTimetableEntry,
    getTimetableEntries,
    getTimetableEntryById,
    getTimetableOptions,
    updateTimetableEntry,
} from "../controllers/timetable.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";
import { authorizePermissions } from "../middleware/permission.middleware.js";
import {
    validate,
    validateParams,
    validateQuery,
} from "../middleware/validate.middleware.js";
import {
    createTimetableEntrySchema,
    timetableIdParamSchema,
    timetableListQuerySchema,
    updateTimetableEntrySchema,
} from "../validators/timetable.validator.js";

const router = Router();

router.use(authMiddleware);

router.get(
    "/options",
    authorizePermissions("timetable:read"),
    getTimetableOptions
);

router.get(
    "/",
    authorizePermissions("timetable:read"),
    validateQuery(timetableListQuerySchema),
    getTimetableEntries
);

router.post(
    "/",
    authorizePermissions("timetable:create"),
    validate(createTimetableEntrySchema),
    createTimetableEntry
);

router.get(
    "/:id",
    authorizePermissions("timetable:read"),
    validateParams(timetableIdParamSchema),
    getTimetableEntryById
);

router.put(
    "/:id",
    authorizePermissions("timetable:update"),
    validateParams(timetableIdParamSchema),
    validate(updateTimetableEntrySchema),
    updateTimetableEntry
);

router.delete(
    "/:id",
    authorizePermissions("timetable:delete"),
    validateParams(timetableIdParamSchema),
    deleteTimetableEntry
);

export default router;
