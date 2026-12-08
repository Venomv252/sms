import { Router } from "express";
import prisma from "../config/prisma.js";
import { auth, allowRoles } from "../middleware/auth.js";
import auditLog from "../services/auditLog.service.js";

const router = Router();
router.use(auth);

// ============================================================
// SUPER ADMIN: AUDIT LOGS LIST WITH FILTERING & PAGINATION
// ============================================================

router.get(
  "/",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const {
        page = 1,
        limit = 50,
        action,
        module,
        status,
        actorRole,
        schoolId,
        actorUserId,
        entityType,
        entityId,
        search,
        dateFrom,
        dateTo,
        sortBy = "createdAt",
        sortOrder = "desc",
      } = req.query;

      // Build where clause
      const where = {};

      // Filter by action
      if (action && typeof action === "string") {
        where.action = action.toUpperCase();
      }

      // Filter by module
      if (module && typeof module === "string") {
        where.module = module.toUpperCase();
      }

      // Filter by status
      if (status && ["SUCCESS", "FAILURE"].includes(status.toUpperCase())) {
        where.status = status.toUpperCase();
      }

      // Filter by actor role
      if (actorRole && typeof actorRole === "string") {
        where.actorRole = actorRole.toUpperCase();
      }

      // Filter by school ID
      if (schoolId && typeof schoolId === "string") {
        where.schoolId = schoolId;
      }

      // Filter by actor user ID
      if (actorUserId && typeof actorUserId === "string") {
        where.actorUserId = actorUserId;
      }

      // Filter by entity type
      if (entityType && typeof entityType === "string") {
        where.entityType = entityType.toUpperCase();
      }

      // Filter by entity ID
      if (entityId && typeof entityId === "string") {
        where.entityId = entityId;
      }

      // Date range filter
      if (dateFrom || dateTo) {
        where.createdAt = {};
        if (dateFrom) {
          const fromDate = new Date(dateFrom);
          if (!isNaN(fromDate.getTime())) {
            where.createdAt.gte = fromDate;
          }
        }
        if (dateTo) {
          const toDate = new Date(dateTo);
          if (!isNaN(toDate.getTime())) {
            // Add 1 day to include the entire day
            toDate.setDate(toDate.getDate() + 1);
            where.createdAt.lt = toDate;
          }
        }
      }

      // Search in description, actor name, or entity ID
      if (search && typeof search === "string" && search.trim()) {
        const searchTerm = search.trim();
        where.OR = [
          { description: { contains: searchTerm, mode: "insensitive" } },
          { actorName: { contains: searchTerm, mode: "insensitive" } },
          { actorEmail: { contains: searchTerm, mode: "insensitive" } },
          { entityId: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      // Validate pagination
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));

      // Validate sort field
      const validSortFields = ["createdAt", "action", "module", "status", "actorRole"];
      const orderByField = validSortFields.includes(sortBy) ? sortBy : "createdAt";
      const orderByDirection = sortOrder === "asc" ? "asc" : "desc";

      // Execute queries in parallel
      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          skip: (pageNum - 1) * limitNum,
          take: limitNum,
          orderBy: { [orderByField]: orderByDirection },
          select: {
            id: true,
            action: true,
            module: true,
            entityType: true,
            entityId: true,
            description: true,
            actorUserId: true,
            actorName: true,
            actorRole: true,
            actorEmail: true,
            schoolId: true,
            status: true,
            errorMessage: true,
            ipAddress: true,
            requestId: true,
            createdAt: true,
          },
        }),
        prisma.auditLog.count({ where }),
      ]);

      res.json({
        status: "success",
        data: {
          logs,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// SUPER ADMIN: AUDIT LOG DETAILS BY ID
// ============================================================

router.get(
  "/:id",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const log = await prisma.auditLog.findUnique({
        where: { id: req.params.id },
        select: {
          id: true,
          action: true,
          module: true,
          entityType: true,
          entityId: true,
          description: true,
          actorUserId: true,
          actorName: true,
          actorRole: true,
          actorEmail: true,
          schoolId: true,
          beforeState: true,
          afterState: true,
          status: true,
          errorMessage: true,
          ipAddress: true,
          userAgent: true,
          requestId: true,
          createdAt: true,
        },
      });

      if (!log) {
        return res.status(404).json({
          status: "error",
          message: "Audit log entry not found",
        });
      }

      res.json({
        status: "success",
        data: log,
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// SUPER ADMIN: AUDIT LOGS STATISTICS
// ============================================================

router.get(
  "/stats/summary",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const { dateFrom, dateTo } = req.query;

      // Build date filter
      const dateFilter = {};
      if (dateFrom || dateTo) {
        dateFilter.createdAt = {};
        if (dateFrom) {
          const fromDate = new Date(dateFrom);
          if (!isNaN(fromDate.getTime())) {
            dateFilter.createdAt.gte = fromDate;
          }
        }
        if (dateTo) {
          const toDate = new Date(dateTo);
          if (!isNaN(toDate.getTime())) {
            toDate.setDate(toDate.getDate() + 1);
            dateFilter.createdAt.lt = toDate;
          }
        }
      } else {
        // Default to last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        dateFilter.createdAt = { gte: thirtyDaysAgo };
      }

      // Run all aggregations in parallel
      const [
        totalLogs,
        successLogs,
        failedLogs,
        byAction,
        byModule,
        byRole,
        recentFailures,
        topActors,
      ] = await Promise.all([
        // Total logs count
        prisma.auditLog.count({ where: dateFilter }),

        // Success count
        prisma.auditLog.count({
          where: { ...dateFilter, status: "SUCCESS" },
        }),

        // Failure count
        prisma.auditLog.count({
          where: { ...dateFilter, status: "FAILURE" },
        }),

        // Group by action
        prisma.auditLog.groupBy({
          by: ["action"],
          where: dateFilter,
          _count: { id: true },
          orderBy: { _count: { id: "desc" } },
          take: 10,
        }),

        // Group by module
        prisma.auditLog.groupBy({
          by: ["module"],
          where: dateFilter,
          _count: { id: true },
          orderBy: { _count: { id: "desc" } },
          take: 10,
        }),

        // Group by actor role
        prisma.auditLog.groupBy({
          by: ["actorRole"],
          where: dateFilter,
          _count: { id: true },
          orderBy: { _count: { id: "desc" } },
        }),

        // Recent failures (last 20)
        prisma.auditLog.findMany({
          where: { ...dateFilter, status: "FAILURE" },
          take: 20,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            action: true,
            module: true,
            actorName: true,
            actorRole: true,
            errorMessage: true,
            createdAt: true,
          },
        }),

        // Top 10 most active actors
        prisma.auditLog.groupBy({
          by: ["actorUserId", "actorName", "actorRole"],
          where: dateFilter,
          _count: { id: true },
          orderBy: { _count: { id: "desc" } },
          take: 10,
        }),
      ]);

      res.json({
        status: "success",
        data: {
          summary: {
            total: totalLogs,
            success: successLogs,
            failed: failedLogs,
            successRate:
              totalLogs > 0
                ? Number(((successLogs / totalLogs) * 100).toFixed(2))
                : 0,
          },
          byAction: byAction.map((item) => ({
            action: item.action,
            count: item._count.id,
          })),
          byModule: byModule.map((item) => ({
            module: item.module,
            count: item._count.id,
          })),
          byRole: byRole.map((item) => ({
            role: item.actorRole,
            count: item._count.id,
          })),
          recentFailures,
          topActors: topActors.map((item) => ({
            userId: item.actorUserId,
            name: item.actorName,
            role: item.actorRole,
            activityCount: item._count.id,
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// SUPER ADMIN: AUDIT LOGS CSV EXPORT
// ============================================================

router.get(
  "/export/csv",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const {
        action,
        module,
        status,
        actorRole,
        schoolId,
        actorUserId,
        entityType,
        entityId,
        search,
        dateFrom,
        dateTo,
        limit = 1000, // Max export limit
      } = req.query;

      // Build where clause (same as list endpoint)
      const where = {};

      if (action && typeof action === "string") {
        where.action = action.toUpperCase();
      }

      if (module && typeof module === "string") {
        where.module = module.toUpperCase();
      }

      if (status && ["SUCCESS", "FAILURE"].includes(status.toUpperCase())) {
        where.status = status.toUpperCase();
      }

      if (actorRole && typeof actorRole === "string") {
        where.actorRole = actorRole.toUpperCase();
      }

      if (schoolId && typeof schoolId === "string") {
        where.schoolId = schoolId;
      }

      if (actorUserId && typeof actorUserId === "string") {
        where.actorUserId = actorUserId;
      }

      if (entityType && typeof entityType === "string") {
        where.entityType = entityType.toUpperCase();
      }

      if (entityId && typeof entityId === "string") {
        where.entityId = entityId;
      }

      if (dateFrom || dateTo) {
        where.createdAt = {};
        if (dateFrom) {
          const fromDate = new Date(dateFrom);
          if (!isNaN(fromDate.getTime())) {
            where.createdAt.gte = fromDate;
          }
        }
        if (dateTo) {
          const toDate = new Date(dateTo);
          if (!isNaN(toDate.getTime())) {
            toDate.setDate(toDate.getDate() + 1);
            where.createdAt.lt = toDate;
          }
        }
      }

      if (search && typeof search === "string" && search.trim()) {
        const searchTerm = search.trim();
        where.OR = [
          { description: { contains: searchTerm, mode: "insensitive" } },
          { actorName: { contains: searchTerm, mode: "insensitive" } },
          { actorEmail: { contains: searchTerm, mode: "insensitive" } },
          { entityId: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      // Limit to max 10000 records for export
      const exportLimit = Math.min(10000, Math.max(1, parseInt(limit, 10) || 1000));

      // Fetch logs
      const logs = await prisma.auditLog.findMany({
        where,
        take: exportLimit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          action: true,
          module: true,
          entityType: true,
          entityId: true,
          description: true,
          actorUserId: true,
          actorName: true,
          actorRole: true,
          actorEmail: true,
          schoolId: true,
          status: true,
          errorMessage: true,
          ipAddress: true,
          requestId: true,
        },
      });

      // Log the export action
      await auditLog.logExport(req, "AUDIT_LOGS", logs.length);

      // Generate CSV content
      const csvHeaders = [
        "ID",
        "Timestamp",
        "Action",
        "Module",
        "Status",
        "Actor Name",
        "Actor Role",
        "Actor Email",
        "Entity Type",
        "Entity ID",
        "Description",
        "School ID",
        "IP Address",
        "Request ID",
        "Error Message",
      ];

      const csvRows = logs.map((log) => [
        log.id,
        log.createdAt.toISOString(),
        log.action,
        log.module || "",
        log.status,
        log.actorName || "",
        log.actorRole || "",
        log.actorEmail || "",
        log.entityType || "",
        log.entityId || "",
        // Escape description for CSV (remove newlines, escape quotes)
        log.description
          ? `"${log.description.replace(/"/g, '""').replace(/\n/g, " ")}"`
          : "",
        log.schoolId || "",
        log.ipAddress || "",
        log.requestId || "",
        log.errorMessage
          ? `"${log.errorMessage.replace(/"/g, '""').replace(/\n/g, " ")}"`
          : "",
      ]);

      // Build CSV content
      const csvContent = [
        csvHeaders.join(","),
        ...csvRows.map((row) => row.join(",")),
      ].join("\n");

      // Set response headers for CSV download
      const timestamp = new Date().toISOString().split("T")[0];
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="audit-logs-${timestamp}.csv"`
      );

      res.send(csvContent);
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// SUPER ADMIN: AVAILABLE FILTERS (FOR UI DROPDOWNS)
// ============================================================

router.get(
  "/filters/options",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      // Get unique values for filter dropdowns
      const [actions, modules, roles] = await Promise.all([
        prisma.auditLog.findMany({
          distinct: ["action"],
          select: { action: true },
          orderBy: { action: "asc" },
        }),
        prisma.auditLog.findMany({
          distinct: ["module"],
          where: { module: { not: null } },
          select: { module: true },
          orderBy: { module: "asc" },
        }),
        prisma.auditLog.findMany({
          distinct: ["actorRole"],
          select: { actorRole: true },
          orderBy: { actorRole: "asc" },
        }),
      ]);

      res.json({
        status: "success",
        data: {
          actions: actions.map((a) => a.action),
          modules: modules.map((m) => m.module).filter(Boolean), // Filter out null values
          roles: roles.map((r) => r.actorRole),
          statuses: ["SUCCESS", "FAILURE"],
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
