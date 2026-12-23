
import dotenv from "dotenv";
dotenv.config();

import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import authRoutes from "./routes/auth.routes.js";
import studentRoutes from "./routes/student.routes.js";
import teacherRoutes from "./routes/teacher.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import classRoutes from "./routes/class.routes.js";
import sectionRoutes from "./routes/section.routes.js";
import feeRoutes from "./routes/fee.routes.js";
import studentFeeRoutes from "./routes/student-fee.routes.js";
import examRoutes from "./routes/exam.routes.js";
import homeworkRoutes from "./routes/homework.routes.js";
import timetableRoutes from "./routes/timetable.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import superAdminRoutes from "./routes/super-admin.routes.js";
import schoolRoutes from "./routes/school.routes.js";
import financeRoutes from "./routes/finance.routes.js";

import { notFoundMiddleware } from "./middleware/not-found.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

// Vercel's Express builder type-checks this default import as a namespace.
const helmetMiddleware = helmet as unknown as typeof import("helmet").default;

const app: Express = express();

app.use(helmetMiddleware());
app.use(cors());
app.use(express.json());

app.use(
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 100,
    })
);

app.get("/", (_req: Request, res: Response) => {
    res.json({
        success: true,
        message: "School Management SaaS API is running",
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/sections", sectionRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/student-fees", studentFeeRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/homework", homeworkRoutes);
app.use("/api/timetable", timetableRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/super-admin", superAdminRoutes);
app.use("/api/school", schoolRoutes);
app.use("/api/finance", financeRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

const PORT = Number(process.env.PORT) || 5000;

if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`API running on port ${PORT}`);
    });
}

export default app;
