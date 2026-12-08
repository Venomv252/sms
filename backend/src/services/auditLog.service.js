/**
 * Centralized Audit Logging Service
 * 
 * Production-grade audit logging with:
 * - Automatic sensitive data sanitization
 * - Actor information snapshots
 * - Request context tracking
 * - Secure by default
 * 
 * CRITICAL SECURITY RULES:
 * 1. Never log passwords, password hashes, tokens, API keys, or secrets
 * 2. Actor identity MUST come from authenticated server context (req.user)
 * 3. Never trust actor information from client requests
 * 4. Sanitize all state snapshots before storage
 * 5. Handle logging failures gracefully without exposing secrets
 */

import prisma from "../config/prisma.js";

/**
 * Sensitive field patterns that should NEVER be logged
 * These patterns are matched recursively through nested objects
 */
const SENSITIVE_FIELD_PATTERNS = [
  // Authentication & Authorization
  /password/i,
  /passwd/i,
  /pwd/i,
  /secret/i,
  /token/i,
  /jwt/i,
  /bearer/i,
  /authorization/i,
  /auth/i,
  /api[_-]?key/i,
  /access[_-]?key/i,
  /private[_-]?key/i,
  
  // Credentials
  /credential/i,
  /salt/i,
  /hash/i,
  /tokenVersion/i,
  
  // Security codes
  /otp/i,
  /pin/i,
  /cvv/i,
  /ssn/i,
  /social[_-]?security/i,
  
  // Financial
  /credit[_-]?card/i,
  /card[_-]?number/i,
  /account[_-]?number/i,
  /routing[_-]?number/i,
  /bank[_-]?account/i,
  
  // Session data
  /session[_-]?id/i,
  /refresh[_-]?token/i,
  /access[_-]?token/i,
  /csrf/i,
];

/**
 * Recursively sanitize an object by removing/redacting sensitive fields
 * @param {any} obj - Object to sanitize
 * @param {number} depth - Current recursion depth (prevents infinite loops)
 * @returns {any} - Sanitized copy of the object
 */
function sanitizeData(obj, depth = 0) {
  // Prevent infinite recursion
  if (depth > 10) {
    return "[MAX_DEPTH_EXCEEDED]";
  }

  // Handle null/undefined
  if (obj === null || obj === undefined) {
    return obj;
  }

  // Handle primitives
  if (typeof obj !== "object") {
    return obj;
  }

  // Handle Date objects
  if (obj instanceof Date) {
    return obj.toISOString();
  }

  // Handle Arrays
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeData(item, depth + 1));
  }

  // Handle Objects
  const sanitized = {};

  for (const [key, value] of Object.entries(obj)) {
    // Check if this field matches any sensitive pattern
    const isSensitive = SENSITIVE_FIELD_PATTERNS.some((pattern) =>
      pattern.test(key)
    );

    if (isSensitive) {
      // Redact sensitive fields
      sanitized[key] = "[REDACTED]";
    } else if (value && typeof value === "object") {
      // Recursively sanitize nested objects
      sanitized[key] = sanitizeData(value, depth + 1);
    } else {
      // Keep safe primitives
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Extract actor information from authenticated request context
 * @param {Object} user - req.user from authenticated request
 * @param {Object} fullUserData - Optional full user data if available
 * @returns {Object} - Actor snapshot
 */
function getActorSnapshot(user, fullUserData = null) {
  if (!user || !user.id) {
    throw new Error("Actor information is required for audit logging");
  }

  return {
    actorUserId: user.id,
    actorName: fullUserData
      ? `${fullUserData.firstName || ""} ${fullUserData.lastName || ""}`.trim()
      : user.firstName && user.lastName
      ? `${user.firstName} ${user.lastName}`.trim()
      : "System User",
    actorRole: user.role || "UNKNOWN",
    actorEmail: fullUserData?.email || user.email || null,
  };
}

/**
 * Extract request metadata for audit context
 * @param {Object} req - Express request object
 * @returns {Object} - Request metadata
 */
function getRequestMetadata(req) {
  return {
    ipAddress: req.ip || req.connection?.remoteAddress || null,
    userAgent: req.get("user-agent") || null,
    requestId: req.id || req.headers["x-request-id"] || null,
  };
}

/**
 * Log an audit event
 * 
 * @param {Object} params - Audit log parameters
 * @param {Object} params.actor - Actor from req.user (REQUIRED)
 * @param {string} params.action - Audit action (from AuditAction enum)
 * @param {string} params.description - Human-readable description
 * @param {Object} [params.request] - Express request object
 * @param {string} [params.module] - Module name (e.g., "SCHOOL", "USER", "AUTH")
 * @param {string} [params.schoolId] - School ID if applicable
 * @param {string} [params.entityType] - Entity type (e.g., "School", "User")
 * @param {string} [params.entityId] - Entity ID
 * @param {Object} [params.beforeState] - State before action
 * @param {Object} [params.afterState] - State after action
 * @param {Object} [params.fullUserData] - Full user data for actor name/email
 * @param {string} [params.status] - SUCCESS or FAILURE
 * @param {string} [params.errorMessage] - Error message if status is FAILURE
 * @returns {Promise<Object>} - Created audit log record
 */
async function logAudit({
  actor,
  action,
  description,
  request = null,
  module = null,
  schoolId = null,
  entityType = null,
  entityId = null,
  beforeState = null,
  afterState = null,
  fullUserData = null,
  status = "SUCCESS",
  errorMessage = null,
}) {
  try {
    // Validate required parameters
    if (!actor || !actor.id) {
      console.error("[AuditLog] Missing actor information");
      throw new Error("Actor information is required");
    }

    if (!action) {
      console.error("[AuditLog] Missing action");
      throw new Error("Action is required");
    }

    if (!description) {
      console.error("[AuditLog] Missing description");
      throw new Error("Description is required");
    }

    // Get actor snapshot
    const actorSnapshot = getActorSnapshot(actor, fullUserData);

    // Get request metadata
    const requestMetadata = request ? getRequestMetadata(request) : {};

    // Sanitize state snapshots (CRITICAL: Remove sensitive data)
    const sanitizedBeforeState = beforeState
      ? sanitizeData(beforeState)
      : null;
    const sanitizedAfterState = afterState ? sanitizeData(afterState) : null;

    // Create audit log record
    const auditLog = await prisma.auditLog.create({
      data: {
        // Actor information (snapshot at time of action)
        ...actorSnapshot,

        // Action details
        action,
        description,
        module,
        status,
        errorMessage,

        // Context
        schoolId: schoolId || actor.schoolId || null,
        entityType,
        entityId,

        // State snapshots (sanitized)
        beforeState: sanitizedBeforeState,
        afterState: sanitizedAfterState,

        // Request metadata
        ...requestMetadata,
      },
    });

    return auditLog;
  } catch (error) {
    // Log error but don't throw - audit failures should not break business operations
    console.error("[AuditLog] Failed to create audit log:", {
      action,
      module,
      actorId: actor?.id,
      error: error.message,
      // DO NOT log the full error or parameters - might contain sensitive data
    });

    // For critical security events, we might want to handle differently
    if (["LOGIN", "LOGIN_FAILED", "PASSWORD_CHANGE"].includes(action)) {
      console.error("[AuditLog] CRITICAL: Failed to log security event:", action);
    }

    // Return null to indicate logging failed
    return null;
  }
}

/**
 * Log a successful authentication event
 */
async function logLogin({ actor, request, fullUserData }) {
  return logAudit({
    actor,
    action: "LOGIN",
    description: `User logged in successfully`,
    module: "AUTHENTICATION",
    request,
    fullUserData,
  });
}

/**
 * Log a failed authentication attempt
 */
async function logLoginFailed({ identifier, request, reason = "Invalid credentials" }) {
  // For failed login, we don't have actor from req.user
  // Create a placeholder actor for failed attempts
  const placeholderActor = {
    id: "00000000-0000-0000-0000-000000000000", // System placeholder
  };

  return logAudit({
    actor: placeholderActor,
    action: "LOGIN_FAILED",
    description: `Failed login attempt for: ${identifier}`,
    module: "AUTHENTICATION",
    request,
    fullUserData: {
      firstName: "Failed",
      lastName: "Login",
      email: identifier,
    },
    status: "FAILURE",
    errorMessage: reason,
  });
}

/**
 * Log a logout event
 */
async function logLogout({ actor, request, fullUserData }) {
  return logAudit({
    actor,
    action: "LOGOUT",
    description: `User logged out`,
    module: "AUTHENTICATION",
    request,
    fullUserData,
  });
}

/**
 * Log a password change
 */
async function logPasswordChange({ actor, request, fullUserData, forced = false }) {
  return logAudit({
    actor,
    action: "PASSWORD_CHANGE",
    description: forced
      ? `User changed password (mandatory)`
      : `User changed password`,
    module: "AUTHENTICATION",
    request,
    fullUserData,
  });
}

/**
 * Log a password reset request
 */
async function logPasswordResetRequest({ identifier, request }) {
  const placeholderActor = {
    id: "00000000-0000-0000-0000-000000000000",
  };

  return logAudit({
    actor: placeholderActor,
    action: "PASSWORD_RESET_REQUEST",
    description: `Password reset requested for: ${identifier}`,
    module: "AUTHENTICATION",
    request,
    fullUserData: {
      firstName: "Password",
      lastName: "Reset",
      email: identifier,
    },
  });
}

/**
 * Log a password reset completion
 */
async function logPasswordReset({ userId, request }) {
  return logAudit({
    actor: { id: userId },
    action: "PASSWORD_RESET",
    description: `Password was reset via reset token`,
    module: "AUTHENTICATION",
    request,
  });
}

/**
 * Log session revocation
 */
async function logSessionRevoked({ actor, request, fullUserData, reason }) {
  return logAudit({
    actor,
    action: "SESSION_REVOKED",
    description: `Session revoked: ${reason}`,
    module: "AUTHENTICATION",
    request,
    fullUserData,
  });
}

/**
 * Log school creation
 */
async function logSchoolCreated({ actor, request, school, fullUserData }) {
  return logAudit({
    actor,
    action: "CREATE",
    description: `Created school: ${school.name} (${school.code})`,
    module: "SCHOOL",
    entityType: "School",
    entityId: school.id,
    afterState: school,
    request,
    fullUserData,
  });
}

/**
 * Log school update
 */
async function logSchoolUpdated({ actor, request, schoolId, before, after, fullUserData }) {
  return logAudit({
    actor,
    action: "UPDATE",
    description: `Updated school: ${after.name || before.name}`,
    module: "SCHOOL",
    entityType: "School",
    entityId: schoolId,
    beforeState: before,
    afterState: after,
    request,
    fullUserData,
  });
}

/**
 * Log school deletion
 */
async function logSchoolDeleted({ actor, request, school, fullUserData }) {
  return logAudit({
    actor,
    action: "DELETE",
    description: `Deleted school: ${school.name} (${school.code})`,
    module: "SCHOOL",
    entityType: "School",
    entityId: school.id,
    beforeState: school,
    request,
    fullUserData,
  });
}

/**
 * Log director creation
 */
async function logDirectorCreated({ actor, request, director, assignedSchools, fullUserData }) {
  return logAudit({
    actor,
    action: "CREATE",
    description: `Created director: ${director.firstName} ${director.lastName} (${director.email})`,
    module: "USER",
    entityType: "Director",
    entityId: director.id,
    afterState: {
      ...director,
      assignedSchools: assignedSchools.length,
    },
    request,
    fullUserData,
  });
}

/**
 * Log director update
 */
async function logDirectorUpdated({ actor, request, directorId, before, after, fullUserData }) {
  return logAudit({
    actor,
    action: "UPDATE",
    description: `Updated director: ${after.firstName || before.firstName} ${after.lastName || before.lastName}`,
    module: "USER",
    entityType: "Director",
    entityId: directorId,
    beforeState: before,
    afterState: after,
    request,
    fullUserData,
  });
}

/**
 * Log director deletion
 */
async function logDirectorDeleted({ actor, request, director, fullUserData }) {
  return logAudit({
    actor,
    action: "DELETE",
    description: `Deleted director: ${director.firstName} ${director.lastName}`,
    module: "USER",
    entityType: "Director",
    entityId: director.id,
    beforeState: director,
    request,
    fullUserData,
  });
}

/**
 * Log platform setting change
 */
async function logSettingChanged({ actor, request, key, before, after, fullUserData }) {
  return logAudit({
    actor,
    action: "UPDATE",
    description: `Updated platform setting: ${key}`,
    module: "SETTINGS",
    entityType: "PlatformSetting",
    entityId: key,
    beforeState: { key, value: before },
    afterState: { key, value: after },
    request,
    fullUserData,
  });
}

/**
 * Log notification creation
 */
async function logNotificationCreated({ actor, request, notification, fullUserData }) {
  return logAudit({
    actor,
    action: "CREATE",
    description: `Created platform notification: ${notification.title}`,
    module: "NOTIFICATION",
    entityType: "PlatformNotification",
    entityId: notification.id,
    afterState: notification,
    request,
    fullUserData,
  });
}

/**
 * Log platform issue status change
 */
async function logIssueStatusChanged({ actor, request, issueId, before, after, fullUserData }) {
  return logAudit({
    actor,
    action: "UPDATE",
    description: `Updated issue status: ${before.status} → ${after.status}`,
    module: "ISSUE",
    entityType: "PlatformIssue",
    entityId: issueId,
    beforeState: before,
    afterState: after,
    request,
    fullUserData,
  });
}

/**
 * Log unauthorized access attempt
 */
async function logAccessDenied({ actor, request, resource, reason, fullUserData }) {
  return logAudit({
    actor,
    action: "ACCESS_DENIED",
    description: `Access denied to ${resource}: ${reason}`,
    module: "SECURITY",
    request,
    fullUserData,
    status: "FAILURE",
    errorMessage: reason,
  });
}

/**
 * Log data export
 */
async function logDataExport({ actor, request, exportType, recordCount, fullUserData }) {
  return logAudit({
    actor,
    action: "EXPORT",
    description: `Exported ${recordCount} records of type: ${exportType}`,
    module: "DATA_EXPORT",
    request,
    fullUserData,
  });
}

/**
 * Convenience function for transaction-based logging
 * Use this when you need audit log to be part of the same transaction as business operation
 */
async function logAuditInTransaction(tx, params) {
  try {
    const actorSnapshot = getActorSnapshot(params.actor, params.fullUserData);
    const requestMetadata = params.request ? getRequestMetadata(params.request) : {};
    const sanitizedBeforeState = params.beforeState ? sanitizeData(params.beforeState) : null;
    const sanitizedAfterState = params.afterState ? sanitizeData(params.afterState) : null;

    return await tx.auditLog.create({
      data: {
        ...actorSnapshot,
        action: params.action,
        description: params.description,
        module: params.module || null,
        status: params.status || "SUCCESS",
        errorMessage: params.errorMessage || null,
        schoolId: params.schoolId || params.actor.schoolId || null,
        entityType: params.entityType || null,
        entityId: params.entityId || null,
        beforeState: sanitizedBeforeState,
        afterState: sanitizedAfterState,
        ...requestMetadata,
      },
    });
  } catch (error) {
    console.error("[AuditLog] Failed to create audit log in transaction:", error.message);
    // In transaction context, we might want to throw to rollback the entire transaction
    // for critical security operations. For non-critical operations, we can return null.
    if (["LOGIN", "PASSWORD_CHANGE"].includes(params.action)) {
      throw error;
    }
    return null;
  }
}

// ============================================================
// SIMPLIFIED WRAPPER FUNCTIONS (req-based API)
// ============================================================

/**
 * Wrapper functions that extract actor from req.user automatically
 * These provide a simpler API for route handlers
 */

async function logSchoolCreate(req, school, tx = null) {
  if (!req.user) return null;
  return await logAuditInTransaction({
    actor: req.user,
    action: "CREATE",
    module: "SCHOOL",
    entityType: "SCHOOL",
    entityId: school.id,
    description: `Created school: ${school.name} (${school.code})`,
    afterState: school,
    request: req,
    tx,
  });
}

async function logSchoolUpdate(req, before, after, tx = null) {
  if (!req.user) return null;
  return await logAuditInTransaction({
    actor: req.user,
    action: "UPDATE",
    module: "SCHOOL",
    entityType: "SCHOOL",
    entityId: after.id,
    description: `Updated school: ${after.name}`,
    beforeState: before,
    afterState: after,
    request: req,
    tx,
  });
}

async function logSchoolDelete(req, school, deletionSummary, tx = null) {
  if (!req.user) return null;
  return await logAuditInTransaction({
    actor: req.user,
    action: "DELETE",
    module: "SCHOOL",
    entityType: "SCHOOL",
    entityId: school.id,
    description: `Deleted school: ${school.name} (deleted ${deletionSummary.deleted.users} users, ${deletionSummary.deleted.students} students)`,
    beforeState: school,
    afterState: deletionSummary,
    request: req,
    tx,
  });
}

async function logDirectorCreate(req, director, schoolIds, tx = null) {
  if (!req.user) return null;
  return await logAuditInTransaction({
    actor: req.user,
    action: "CREATE",
    module: "DIRECTOR",
    entityType: "DIRECTOR",
    entityId: director.id,
    description: `Created director: ${director.firstName} ${director.lastName} (${director.username}) with ${schoolIds.length} school(s)`,
    afterState: { director, assignedSchools: schoolIds },
    request: req,
    tx,
  });
}

async function logDirectorUpdate(req, before, after, oldSchoolIds, newSchoolIds, tx = null) {
  if (!req.user) return null;
  const changes = [];
  if (before.firstName !== after.firstName || before.lastName !== after.lastName) {
    changes.push("name");
  }
  if (before.email !== after.email) changes.push("email");
  if (before.username !== after.username) changes.push("username");
  if (newSchoolIds && JSON.stringify(oldSchoolIds) !== JSON.stringify(newSchoolIds)) {
    changes.push("school assignments");
  }
  
  return await logAuditInTransaction({
    actor: req.user,
    action: "UPDATE",
    module: "DIRECTOR",
    entityType: "DIRECTOR",
    entityId: after.id,
    description: `Updated director: ${after.firstName} ${after.lastName} (changed: ${changes.join(", ")})`,
    beforeState: { ...before, assignedSchools: oldSchoolIds },
    afterState: { ...after, assignedSchools: newSchoolIds },
    request: req,
    tx,
  });
}

async function logDirectorDelete(req, director, tx = null) {
  if (!req.user) return null;
  return await logAuditInTransaction({
    actor: req.user,
    action: "DELETE",
    module: "DIRECTOR",
    entityType: "DIRECTOR",
    entityId: director.id,
    description: `Deleted director: ${director.firstName} ${director.lastName} (${director.username})`,
    beforeState: director,
    request: req,
    tx,
  });
}

async function logSettingUpdate(req, key, oldValue, newValue, tx = null) {
  if (!req.user) return null;
  return await logAuditInTransaction({
    actor: req.user,
    action: "UPDATE",
    module: "PLATFORM",
    entityType: "SETTING",
    entityId: key,
    description: `Updated platform setting: ${key}`,
    beforeState: { [key]: oldValue },
    afterState: { [key]: newValue },
    request: req,
    tx,
  });
}

async function logNotificationCreate(req, notification, tx = null) {
  if (!req.user) return null;
  return await logAuditInTransaction({
    actor: req.user,
    action: "CREATE",
    module: "PLATFORM",
    entityType: "NOTIFICATION",
    entityId: notification.id,
    description: `Created notification: ${notification.title} (${notification.type})`,
    afterState: notification,
    request: req,
    tx,
  });
}

async function logNotificationDelete(req, notification, tx = null) {
  if (!req.user) return null;
  return await logAuditInTransaction({
    actor: req.user,
    action: "DELETE",
    module: "PLATFORM",
    entityType: "NOTIFICATION",
    entityId: notification.id,
    description: `Deleted notification: ${notification.title}`,
    beforeState: notification,
    request: req,
    tx,
  });
}

async function logIssueUpdate(req, before, after, tx = null) {
  if (!req.user) return null;
  const changes = [];
  if (before.status !== after.status) changes.push(`status: ${before.status} → ${after.status}`);
  if (before.severity !== after.severity) changes.push(`severity: ${before.severity} → ${after.severity}`);
  if (before.resolution !== after.resolution) changes.push("resolution");
  
  return await logAuditInTransaction({
    actor: req.user,
    action: "UPDATE",
    module: "PLATFORM",
    entityType: "ISSUE",
    entityId: after.id,
    description: `Updated issue: ${after.title} (${changes.join(", ")})`,
    beforeState: before,
    afterState: after,
    request: req,
    tx,
  });
}

async function logLoginSuccess(req, user, tx = null) {
  if (tx) {
    return await logAuditInTransaction(tx, {
      actor: { id: user.id, role: user.role, name: `${user.firstName} ${user.lastName}`, email: user.email },
      action: "LOGIN",
      module: "AUTH",
      description: `Successful login`,
      afterState: { userId: user.id, role: user.role },
      request: req,
    });
  }
  return await logAudit({
    actor: { id: user.id, role: user.role, name: `${user.firstName} ${user.lastName}`, email: user.email },
    action: "LOGIN",
    module: "AUTH",
    description: `Successful login`,
    afterState: { userId: user.id, role: user.role },
    request: req,
  });
}

async function logLoginFailure(req, username, reason, tx = null) {
  if (tx) {
    return await logAuditInTransaction(tx, {
      actor: { id: null, role: null, name: "Anonymous", email: null },
      action: "LOGIN_FAILED",
      module: "AUTH",
      description: `Failed login attempt for username: ${username}`,
      errorMessage: reason,
      status: "FAILURE",
      request: req,
    });
  }
  return await logAudit({
    actor: { id: null, role: null, name: "Anonymous", email: null },
    action: "LOGIN_FAILED",
    module: "AUTH",
    description: `Failed login attempt for username: ${username}`,
    errorMessage: reason,
    status: "FAILURE",
    request: req,
  });
}

async function logUserLogout(req, user, tx = null) {
  if (tx) {
    return await logAuditInTransaction(tx, {
      actor: { id: user.id, role: user.role, name: user.firstName ? `${user.firstName} ${user.lastName}` : "Unknown", email: user.email },
      action: "LOGOUT",
      module: "AUTH",
      description: `User logged out`,
      request: req,
    });
  }
  return await logAudit({
    actor: { id: user.id, role: user.role, name: user.firstName ? `${user.firstName} ${user.lastName}` : "Unknown", email: user.email },
    action: "LOGOUT",
    module: "AUTH",
    description: `User logged out`,
    request: req,
  });
}

async function logUserPasswordChange(req, user, tx = null) {
  if (tx) {
    return await logAuditInTransaction(tx, {
      actor: { id: user.id, role: user.role, name: user.firstName ? `${user.firstName} ${user.lastName}` : "Unknown", email: user.email },
      action: "PASSWORD_CHANGE",
      module: "AUTH",
      entityType: "USER",
      entityId: user.id,
      description: `Password changed successfully`,
      request: req,
    });
  }
  return await logAudit({
    actor: { id: user.id, role: user.role, name: user.firstName ? `${user.firstName} ${user.lastName}` : "Unknown", email: user.email },
    action: "PASSWORD_CHANGE",
    module: "AUTH",
    entityType: "USER",
    entityId: user.id,
    description: `Password changed successfully`,
    request: req,
  });
}

async function logUserPasswordResetRequest(req, userId, identifier, tx = null) {
  if (tx) {
    return await logAuditInTransaction(tx, {
      actor: { id: null, role: null, name: "Anonymous", email: null },
      action: "PASSWORD_RESET_REQUEST",
      module: "AUTH",
      entityType: "USER",
      entityId: userId,
      description: `Password reset requested for: ${identifier}`,
      request: req,
    });
  }
  return await logAudit({
    actor: { id: null, role: null, name: "Anonymous", email: null },
    action: "PASSWORD_RESET_REQUEST",
    module: "AUTH",
    entityType: "USER",
    entityId: userId,
    description: `Password reset requested for: ${identifier}`,
    request: req,
  });
}

async function logUserPasswordReset(req, tx = null) {
  if (!req.user) return null;
  if (tx) {
    return await logAuditInTransaction(tx, {
      actor: { id: req.user.id, role: null, name: "User", email: null },
      action: "PASSWORD_RESET",
      module: "AUTH",
      entityType: "USER",
      entityId: req.user.id,
      description: `Password reset completed`,
      request: req,
    });
  }
  return await logAudit({
    actor: { id: req.user.id, role: null, name: "User", email: null },
    action: "PASSWORD_RESET",
    module: "AUTH",
    entityType: "USER",
    entityId: req.user.id,
    description: `Password reset completed`,
    request: req,
  });
}

async function logExport(req, entityType, recordCount, tx = null) {
  if (!req.user) return null;
  return await logAuditInTransaction({
    actor: req.user,
    action: "EXPORT",
    module: "PLATFORM",
    entityType,
    description: `Exported ${recordCount} ${entityType} records`,
    request: req,
    tx,
  });
}

export default {
  logAudit,
  logLogin,
  logLoginFailed,
  logLogout,
  logPasswordChange,
  logPasswordReset,
  logPasswordResetRequest,
  logSessionRevoked,
  logSchoolCreated,
  logSchoolUpdated,
  logSchoolDeleted,
  logDirectorCreated,
  logDirectorUpdated,
  logDirectorDeleted,
  logSettingChanged,
  logNotificationCreated,
  logIssueStatusChanged,
  logAccessDenied,
  logDataExport,
  logAuditInTransaction,
  sanitizeData, // Export for testing
  // Simplified req-based wrappers
  logSchoolCreate,
  logSchoolUpdate,
  logSchoolDelete,
  logDirectorCreate,
  logDirectorUpdate,
  logDirectorDelete,
  logSettingUpdate,
  logNotificationCreate,
  logNotificationDelete,
  logIssueUpdate,
  logLoginSuccess,
  logLoginFailure,
  logUserLogout,
  logUserPasswordChange,
  logUserPasswordResetRequest,
  logUserPasswordReset,
  logExport,
};
