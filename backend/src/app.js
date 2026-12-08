
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";

import config from "./config/config.js";
import authRoutes from "./routes/auth.routes.js";
import studentRoutes from "./routes/students.routes.js";
import teacherRoutes from "./routes/teachers.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import homeworkRoutes from "./routes/homework.routes.js";
import resultRoutes from "./routes/results.routes.js";
import feeRoutes from "./routes/fees.routes.js";
import noticeRoutes from "./routes/notices.routes.js";
import scheduleRoutes from "./routes/schedules.routes.js";
import managementRoutes from "./routes/management.routes.js";
import platformRoutes from "./routes/platform.routes.js";
import principalRoutes from "./routes/principal.routes.js";
import accountantRoutes from "./routes/accountant.routes.js";
import leavesRoutes from "./routes/leaves.routes.js";
import driverRoutes from "./routes/driver.routes.js";
import driverRouteCreationRoutes from "./routes/driver.route-creation.routes.js";
import principalTransportRoutes from "./routes/principal.transport.routes.js";
import userTransportRoutes from "./routes/user.transport.routes.js";
import classesRoutes from "./routes/classes.routes.js";
import subjectsRoutes from "./routes/subjects.routes.js";
import substituteAssignmentsRoutes from "./routes/substitute-assignments.routes.js";
import sportsRoutes from "./routes/sports.routes.js";
import auditLogsRoutes from "./routes/auditLogs.routes.js";

import errorHandler from "./middleware/errorHandler.js";
import prisma from "./config/prisma.js";

const app = express();

app.disable("x-powered-by");

// Security headers
app.use(helmet());

// CORS configuration
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header (Postman, server-to-server, etc.)
    if (!origin) {
      return callback(null, true);
    }

    const allowedOrigins = config.client.allowedOrigins;

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.warn(`Blocked CORS request from origin: ${origin}`);
    return callback(new Error("Not allowed by CORS"));
  },

  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-school-id"],
  optionsSuccessStatus: 204,
};

// Handles CORS and OPTIONS preflight requests
app.use(cors(corsOptions));

// Global rate limiter
app.use(
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    limit: config.rateLimit.maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Request parsers
app.use(cookieParser()); // Parse cookies
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Request logging in development
if (config.nodeEnv === "development") {
  app.use(morgan("dev"));
}

// Liveness: confirms the Node process is responsive
// without depending on PostgreSQL.
app.get("/health/live", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Readiness: confirms the API can reach PostgreSQL.
app.get("/health/ready", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database readiness check failed:", error.message);

    return res.status(503).json({
      status: "error",
      database: "unavailable",
      timestamp: new Date().toISOString(),
    });
  }
});

// Backwards-compatible health endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    message: "School Management System API is running",
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/homework", homeworkRoutes);
app.use("/api/results", resultRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/management", managementRoutes);
app.use("/api/platform", platformRoutes);
app.use("/api/principal", principalRoutes);
app.use("/api/accountant", accountantRoutes);
app.use("/api/leaves", leavesRoutes);
app.use("/api/driver", driverRoutes);
app.use("/api/driver", driverRouteCreationRoutes);
app.use("/api/principal", principalTransportRoutes);
app.use("/api", userTransportRoutes); // Parent, Student, Teacher transport APIs
app.use("/api/classes", classesRoutes);
app.use("/api/subjects", subjectsRoutes);
app.use("/api/substitute-assignments", substituteAssignmentsRoutes);
app.use("/api/sports", sportsRoutes);
app.use("/api/audit-logs", auditLogsRoutes); // Audit logs (Super Admin only)

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: "Route not found",
  });
});

// Global error handler
app.use(errorHandler);

export default app;
