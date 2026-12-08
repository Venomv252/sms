# Audit Logs System Documentation

## Overview

Production-grade audit logging system for the School Management System Super Admin Portal. Provides comprehensive security auditing, compliance tracking, and activity monitoring across the entire platform.

## Features

✅ **Comprehensive Logging**
- All Super Admin operations (school, director, settings, notifications, issues)
- Authentication events (login, logout, password changes, resets)
- Automatic sensitive data sanitization
- Before/after state snapshots

✅ **Security-First Design**
- Never logs passwords, tokens, secrets, or hashes
- Actor information from authenticated server context only
- Graceful failure handling (doesn't break business operations)
- Transaction-aware logging for critical operations

✅ **Performance Optimized**
- Indexed queries (createdAt, actorUserId, schoolId, action, module, status, role)
- Efficient pagination
- Background logging (non-blocking)

✅ **Rich Filtering & Search**
- Filter by: action, module, status, actor role, school, date range
- Full-text search across descriptions and actor names
- Export to CSV (up to 10,000 records)

---

## Database Schema

### AuditLog Model

```prisma
model AuditLog {
  id          String   @id @default(cuid())
  
  // Actor Information (snapshot at time of action)
  actorUserId String?
  actorName   String?
  actorRole   String?
  actorEmail  String?
  
  // Action Details
  action      String   // CREATE, UPDATE, DELETE, LOGIN, etc.
  module      String?  // AUTH, SCHOOL, DIRECTOR, PLATFORM, etc.
  entityType  String?  // SCHOOL, DIRECTOR, SETTING, etc.
  entityId    String?
  description String   // Human-readable description
  
  // State Snapshots (sanitized)
  beforeState Json?
  afterState  Json?
  
  // Status & Error Tracking
  status       String  @default("SUCCESS") // SUCCESS | FAILURE
  errorMessage String?
  
  // Request Context
  ipAddress  String?
  userAgent  String?
  requestId  String?  // For correlation across logs
  
  // School Association
  schoolId String?
  school   School? @relation(fields: [schoolId], references: [id], onDelete: Cascade)
  
  createdAt DateTime @default(now())

  @@index([createdAt(sort: Desc)])
  @@index([actorUserId, createdAt(sort: Desc)])
  @@index([schoolId, createdAt(sort: Desc)])
  @@index([action, createdAt(sort: Desc)])
  @@index([module, createdAt(sort: Desc)])
  @@index([status, createdAt(sort: Desc)])
  @@index([actorRole, createdAt(sort: Desc)])
  @@map("audit_logs")
}
```

---

## API Endpoints

All endpoints require `SUPER_ADMIN` role.

### 1. List Audit Logs

```
GET /api/audit-logs
```

**Query Parameters:**
- `page` (number, default: 1) - Page number
- `limit` (number, default: 50, max: 100) - Records per page
- `action` (string) - Filter by action (CREATE, UPDATE, DELETE, LOGIN, etc.)
- `module` (string) - Filter by module (AUTH, SCHOOL, DIRECTOR, PLATFORM)
- `status` (string) - Filter by status (SUCCESS, FAILURE)
- `actorRole` (string) - Filter by actor role (SUPER_ADMIN, DIRECTOR, etc.)
- `schoolId` (string) - Filter by school ID
- `actorUserId` (string) - Filter by actor user ID
- `entityType` (string) - Filter by entity type
- `entityId` (string) - Filter by entity ID
- `dateFrom` (string, YYYY-MM-DD) - Start date
- `dateTo` (string, YYYY-MM-DD) - End date
- `search` (string) - Search in description, actor name, actor email, entity ID
- `sortBy` (string, default: createdAt) - Sort field
- `sortOrder` (string, default: desc) - Sort order (asc, desc)

**Response:**
```json
{
  "status": "success",
  "data": {
    "logs": [
      {
        "id": "clx123...",
        "action": "CREATE",
        "module": "SCHOOL",
        "entityType": "SCHOOL",
        "entityId": "school_id",
        "description": "Created school: ABC High School (ABC)",
        "actorUserId": "user_id",
        "actorName": "John Doe",
        "actorRole": "SUPER_ADMIN",
        "actorEmail": "john@example.com",
        "schoolId": null,
        "status": "SUCCESS",
        "errorMessage": null,
        "ipAddress": "192.168.1.1",
        "requestId": "req_123",
        "createdAt": "2026-12-07T10:30:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 150,
      "totalPages": 3
    }
  }
}
```

### 2. Get Audit Log Details

```
GET /api/audit-logs/:id
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "id": "clx123...",
    "action": "UPDATE",
    "module": "SCHOOL",
    "entityType": "SCHOOL",
    "entityId": "school_id",
    "description": "Updated school: ABC High School",
    "actorUserId": "user_id",
    "actorName": "John Doe",
    "actorRole": "SUPER_ADMIN",
    "actorEmail": "john@example.com",
    "schoolId": null,
    "beforeState": {
      "name": "ABC School",
      "code": "ABC",
      "address": "Old Address"
    },
    "afterState": {
      "name": "ABC High School",
      "code": "ABC",
      "address": "New Address"
    },
    "status": "SUCCESS",
    "errorMessage": null,
    "ipAddress": "192.168.1.1",
    "userAgent": "Mozilla/5.0...",
    "requestId": "req_123",
    "createdAt": "2026-12-07T10:30:00.000Z"
  }
}
```

### 3. Get Statistics

```
GET /api/audit-logs/stats/summary
```

**Query Parameters:**
- `dateFrom` (string, YYYY-MM-DD) - Start date (default: 30 days ago)
- `dateTo` (string, YYYY-MM-DD) - End date (default: today)

**Response:**
```json
{
  "status": "success",
  "data": {
    "summary": {
      "total": 1500,
      "success": 1450,
      "failed": 50,
      "successRate": 96.67
    },
    "byAction": [
      { "action": "LOGIN", "count": 500 },
      { "action": "UPDATE", "count": 300 },
      { "action": "CREATE", "count": 200 }
    ],
    "byModule": [
      { "module": "AUTH", "count": 600 },
      { "module": "SCHOOL", "count": 400 },
      { "module": "PLATFORM", "count": 300 }
    ],
    "byRole": [
      { "role": "SUPER_ADMIN", "count": 800 },
      { "role": "DIRECTOR", "count": 500 }
    ],
    "recentFailures": [
      {
        "id": "clx456...",
        "action": "LOGIN_FAILED",
        "module": "AUTH",
        "actorName": "Anonymous",
        "actorRole": null,
        "errorMessage": "Invalid credentials",
        "createdAt": "2026-12-07T10:25:00.000Z"
      }
    ],
    "topActors": [
      {
        "userId": "user_123",
        "name": "John Doe",
        "role": "SUPER_ADMIN",
        "activityCount": 250
      }
    ]
  }
}
```

### 4. Export to CSV

```
GET /api/audit-logs/export/csv
```

**Query Parameters:** Same as List Audit Logs endpoint, plus:
- `limit` (number, default: 1000, max: 10000) - Max records to export

**Response:** CSV file download
- Filename: `audit-logs-YYYY-MM-DD.csv`
- Columns: ID, Timestamp, Action, Module, Status, Actor Name, Actor Role, Actor Email, Entity Type, Entity ID, Description, School ID, IP Address, Request ID, Error Message

**Note:** Export action is automatically logged in the audit trail.

### 5. Get Filter Options

```
GET /api/audit-logs/filters/options
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "actions": ["CREATE", "UPDATE", "DELETE", "LOGIN", "LOGOUT", ...],
    "modules": ["AUTH", "SCHOOL", "DIRECTOR", "PLATFORM"],
    "roles": ["SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", ...],
    "statuses": ["SUCCESS", "FAILURE"]
  }
}
```

---

## Logged Actions

### Authentication Module
- `LOGIN` - Successful user login
- `LOGIN_FAILED` - Failed login attempt
- `LOGOUT` - User logout
- `PASSWORD_CHANGE` - Password changed by user
- `PASSWORD_RESET_REQUEST` - Password reset requested
- `PASSWORD_RESET` - Password reset completed

### School Management
- `CREATE` - School created
- `UPDATE` - School updated
- `DELETE` - School deleted

### Director Management
- `CREATE` - Director created
- `UPDATE` - Director updated (profile or school assignments)
- `DELETE` - Director deleted

### Platform Operations
- `UPDATE` - Platform setting changed
- `CREATE` - Notification created
- `DELETE` - Notification deleted
- `UPDATE` - Issue status/severity changed

### Data Export
- `EXPORT` - Data exported to CSV

---

## Sensitive Data Sanitization

The system automatically sanitizes 40+ sensitive field patterns before logging:

**Never Logged:**
- Passwords, password hashes, salts
- Tokens, JWT tokens, Bearer tokens
- API keys, access keys, private keys
- Secrets, credentials
- OTP, PIN, CVV codes
- SSN, credit card numbers
- Authorization headers
- Cookie values
- Session IDs

**Sanitization Method:**
- Sensitive fields are replaced with `"[REDACTED]"`
- Applies recursively to nested objects
- Case-insensitive pattern matching

---

## Usage Examples

### Backend - Logging from Routes

```javascript
import auditLog from "../services/auditLog.service.js";

// School creation
await auditLog.logSchoolCreate(req, school);

// School update
await auditLog.logSchoolUpdate(req, oldSchool, newSchool);

// School deletion (in transaction)
await auditLog.logSchoolDelete(req, school, deletionSummary, tx);

// Director creation (in transaction)
await auditLog.logDirectorCreate(req, director, schoolIds, tx);

// Settings update
await auditLog.logSettingUpdate(req, settingKey, oldValue, newValue);
```

### Backend - Logging from Auth Controller

```javascript
// Login success
await auditLog.logLoginSuccess(req, user);

// Login failure
await auditLog.logLoginFailure(req, username, error.message);

// Logout
await auditLog.logUserLogout(req, req.user);

// Password change
await auditLog.logUserPasswordChange(req, req.user);
```

### Frontend - Viewing Logs

```javascript
import { apiGet } from "../api.js";

// Get audit logs
const response = await apiGet("/audit-logs?page=1&limit=50&status=FAILURE");

// Get statistics
const stats = await apiGet("/audit-logs/stats/summary");

// Export CSV
const token = localStorage.getItem("accessToken");
const response = await fetch(
  `${API_URL}/audit-logs/export/csv?dateFrom=2026-12-01`,
  { headers: { Authorization: `Bearer ${token}` } }
);
const blob = await response.blob();
// ... trigger download
```

---

## Security Considerations

### Authorization
- **Super Admin Only**: All audit log endpoints require `SUPER_ADMIN` role
- **Directors Cannot Access**: Platform-wide audit logs are strictly for Super Admins
- **School-scoped logging**: School ID is captured when available

### Actor Trust
- **Never trust client data**: Actor information comes from `req.user` (server-authenticated JWT)
- **No client-supplied actor info**: Frontend cannot forge actor identity
- **Cryptographic verification**: JWT signature verified before logging

### Failure Handling
- **Graceful degradation**: Audit logging failures never break business operations
- **Error logging**: Failed audits are logged to console but don't throw
- **Transaction-aware**: Critical operations use transaction-aware logging

### Data Retention
- **No automatic purging**: Audit logs are permanent by default
- **Manual archival**: Implement external archival process if needed
- **Compliance ready**: Suitable for SOC 2, GDPR, HIPAA audit requirements

---

## Performance Optimization

### Indexes
- Primary: `createdAt DESC` (most common query)
- Secondary: `actorUserId + createdAt`, `schoolId + createdAt`
- Filtered: `action`, `module`, `status`, `actorRole`

### Query Performance
- Pagination: Max 100 records per page
- Filtering: Indexed columns used for WHERE clauses
- Export: Limited to 10,000 records per export

### Async Logging
- Non-blocking: Audit logs written asynchronously
- Try-catch wrapped: Failures don't propagate
- Background execution: Doesn't impact request latency

---

## Testing

### Manual Testing

1. **Start the backend server:**
   ```bash
   cd backend
   npm run dev
   ```

2. **Login as Super Admin** to get a token

3. **Test the API endpoints:**
   ```bash
   export TEST_TOKEN="your-super-admin-jwt-token"
   node test-audit-logs.js
   ```

### Test Scenarios

✅ **Create operations**
- Create a school → Check audit log
- Create a director → Check audit log
- Verify actor information is correct

✅ **Update operations**
- Update school details → Verify before/after state
- Update platform setting → Check old/new values

✅ **Delete operations**
- Delete a notification → Verify deletion is logged
- Check deletion summary in log details

✅ **Authentication**
- Login with correct credentials → Check LOGIN log
- Login with wrong credentials → Check LOGIN_FAILED log
- Change password → Check PASSWORD_CHANGE log

✅ **Filtering & Search**
- Filter by action type
- Filter by date range
- Search by actor name
- Verify pagination works

✅ **Export**
- Export logs to CSV
- Verify export is logged
- Check CSV format and data

✅ **Security**
- Verify sensitive data is redacted
- Confirm Directors cannot access logs
- Test authorization boundaries

---

## Troubleshooting

### Common Issues

**Issue: "Audit log entry not found"**
- Cause: Log ID doesn't exist or was deleted
- Solution: Verify log ID, check if logs were purged

**Issue: "403 Forbidden" when accessing audit logs**
- Cause: User is not SUPER_ADMIN
- Solution: Only Super Admins can access audit logs

**Issue: Sensitive data appears in logs**
- Cause: New field not in sanitization patterns
- Solution: Add pattern to `SENSITIVE_FIELD_PATTERNS` in auditLog.service.js

**Issue: Performance degradation with many logs**
- Cause: Missing indexes or inefficient queries
- Solution: Check query execution plan, verify indexes exist

**Issue: Audit logging failures break operations**
- Cause: Misconfigured error handling
- Solution: Ensure all audit calls are wrapped in try-catch, don't throw errors

---

## Future Enhancements

🔮 **Planned Features:**
- Automated log archival (move old logs to cold storage)
- Real-time log streaming via WebSocket
- Advanced analytics and anomaly detection
- Configurable retention policies
- Role-based filtering (Directors see own school logs only)
- Integration with SIEM systems
- Machine learning for fraud detection

---

## Support

For questions or issues:
- Check this documentation
- Review the code comments in `backend/src/services/auditLog.service.js`
- Inspect the API routes in `backend/src/routes/auditLogs.routes.js`
- Test with `backend/test-audit-logs.js`

---

**Last Updated:** December 7, 2026  
**Version:** 1.0.0  
**Maintainer:** School Management System Team
