import prisma from "../config/prisma.js";

export default function errorHandler(err, req, res, next) {
  console.error("Error:", err);

  // Persist server-side failures for the Super Admin issue tracker without
  // delaying the API response. Client/auth/validation errors are intentionally excluded.
  const issueStatus = err.statusCode || err.status || 500;
  if (issueStatus >= 500 && req.path?.startsWith("/api/")) {
    const pathParts = req.path.split("/").filter(Boolean);
    const moduleName = pathParts[1] || "platform";
    const safeMessage = String(err.message || "Unexpected server error").slice(0, 2000);
    prisma.platformIssue.create({
      data: {
        title: `${req.method} ${req.path}`.slice(0, 180),
        message: safeMessage,
        module: moduleName,
        errorCode: err.code ? String(err.code).slice(0, 100) : err.name || "INTERNAL_SERVER_ERROR",
        severity: issueStatus >= 500 ? "HIGH" : "MEDIUM",
        statusCode: issueStatus,
        requestMethod: req.method,
        requestPath: req.path.slice(0, 500),
        userId: req.user?.id || null,
        userRole: req.user?.role || null,
        schoolId: req.user?.schoolId || null,
        metadata: process.env.NODE_ENV === "development" ? { stack: String(err.stack || "").slice(0, 8000) } : undefined,
      },
    }).catch((logError) => console.error("Unable to persist platform issue:", logError.message));
  }

  if (res.headersSent) return next(err);

  if (err.code === "P2002") {
    return res.status(409).json({ status: "error", message: "A record with this information already exists" });
  }
  if (err.code === "P2025") {
    return res.status(404).json({ status: "error", message: "Record not found" });
  }
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({ status: "error", message: err.name === "TokenExpiredError" ? "Token expired" : "Invalid token" });
  }

  const status = err.statusCode || err.status || 500;
  const message = status >= 500 && process.env.NODE_ENV === "production"
    ? "Internal server error"
    : err.message || "Internal server error";

  res.status(status).json({
    status: "error",
    message,
    ...(process.env.NODE_ENV === "development" ? { stack: err.stack } : {}),
  });
}
