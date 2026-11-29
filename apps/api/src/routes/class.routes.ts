import { Router } from "express";
import { getClasses, createClass } from "../controllers/class.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", getClasses);
router.post("/", createClass);

export default router;