/**
 * Audit Log Middleware
 * 
 * Provides utility functions for adding audit logging to route handlers
 */

import auditLog from "../services/auditLog.service.js";
import prisma from "../config/prisma.js";

/**
 * Get full user data for actor snapshot (for audit logging)
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} - User data or null
 */
async function getFullUserData(userId) {
  try {
    return await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
      },
    });
  } catch (error) {
    console.error("[AuditLog] Failed to fetch user data for audit:", error.message);
    return null;
  }
}

/**
 * Wrapper to add audit logging to route handlers
 * Usage: router.post("/endpoint", withAudit(async (req, res, audit) => { ... }))
 */
function withAudit(handler) {
  return async (req, res, next) => {
    // Create audit helper object
    const audit = {
      /**
       * Log success after operation completes
       */
      logSuccess: async (params) => {
        const fullUserData = await getFullUserData(req.user.id);
        return auditLog.logAudit({
          actor: req.user,
          request: req,
          fullUserData,
          status: "SUCCESS",
          ...params,
        });
      },

      /**
       * Log failure
       */
      logFailure: async (params) => {
        const fullUserData = await getFullUserData(req.user.id);
        return auditLog.logAudit({
          actor: req.user,
          request: req,
          fullUserData,
          status: "FAILURE",
          ...params,
        });
      },

      /**
       * Direct access to audit service
       */
      service: auditLog,
    };

    // Execute handler with audit helper
    try {
      await handler(req, res, next, audit);
    } catch (error) {
      next(error);
    }
  };
}

export { withAudit, getFullUserData };
