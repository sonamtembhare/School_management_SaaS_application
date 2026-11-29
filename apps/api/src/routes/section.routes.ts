import { Router } from "express";
import {
    getSections,
    createSection,
} from "../controllers/section.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", getSections);
router.post("/", createSection);

export default router;