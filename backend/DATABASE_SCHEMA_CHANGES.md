# Database Schema Changes for Transport Management System

**Date:** November 29, 2026  
**Migration:** `transport_approval_workflow`

## Summary

Added route approval workflow and notification tracking capabilities to the existing transport management schema. All changes are **additive** and **non-breaking**.

---

## New Enums

### RouteStatus
```prisma
enum RouteStatus {
  DRAFT              // Route being created by driver
  PENDING_APPROVAL   // Submitted for principal review
  APPROVED           // Approved by principal
  REJECTED           // Rejected by principal
  ACTIVE             // Currently in use
  INACTIVE           // Deactivated
}
```

### NotificationType
```prisma
enum NotificationType {
  APPROACHING_1KM    // Bus is 1km away from pickup point
  APPROACHING_500M   // Bus is 500m away from pickup point
  ARRIVED            // Bus has arrived at pickup point
  TRIP_STARTED       // Trip has started
  TRIP_COMPLETED     // Trip has completed
  ROUTE_CHANGED      // Route assignment changed
}
```

---

## New Models

### RouteSubmission
Tracks driver route proposals and principal approval workflow.

```prisma
model RouteSubmission {
  id              String      @id @default(uuid())
  routeId         String      @unique
  submittedBy     String      // Driver ID
  status          RouteStatus @default(PENDING_APPROVAL)
  submittedAt     DateTime    @default(now())
  reviewedBy      String?     // Principal/Admin User ID
  reviewedAt      DateTime?
  rejectionReason String?
  approvalNotes   String?
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  route BusRoute @relation(fields: [routeId], references: [id], onDelete: Cascade)

  @@index([status])
  @@index([submittedBy])
  @@map("route_submissions")
}
```

**Purpose:**
- Enables driver to submit routes for approval
- Principal can approve/reject with notes
- Audit trail of all route submissions

### TransportNotification
Persistent storage for proximity and event notifications.

```prisma
model TransportNotification {
  id               String           @id @default(uuid())
  studentId        String
  tripId           String
  pickupPointId    String
  notificationType NotificationType
  title            String
  message          String
  distanceMeters   Int?
  sentAt           DateTime         @default(now())
  isRead           Boolean          @default(false)
  deliveredVia     String[]         // ["WEBSOCKET", "FCM", "EMAIL"]
  createdAt        DateTime         @default(now())

  student     Student     @relation(fields: [studentId], references: [id], onDelete: Cascade)
  trip        Trip        @relation(fields: [tripId], references: [id], onDelete: Cascade)
  pickupPoint PickupPoint @relation(fields: [pickupPointId], references: [id], onDelete: Cascade)

  @@unique([tripId, studentId, pickupPointId, notificationType])
  @@index([studentId, sentAt])
  @@index([tripId])
  @@map("transport_notifications")
}
```

**Purpose:**
- Deduplication via unique constraint (prevents duplicate notifications per trip)
- Read/unread tracking
- Multi-channel delivery tracking
- History for parents and students

---

## Modified Models

### BusRoute
Added approval workflow fields.

**New Fields:**
```prisma
status         RouteStatus @default(DRAFT)       // Workflow status
createdBy      String?                           // Driver who created it
isPublished    Boolean     @default(false)       // Publication flag
publishedAt    DateTime?                         // When published
rejectionNotes String?                           // Principal's rejection reason
```

**New Relationships:**
```prisma
submission   RouteSubmission?  // One-to-one relationship
trips        Trip[]            // Routes can be used in multiple trips
```

**New Indexes:**
```prisma
@@index([schoolId, status])   // Filter routes by status within school
@@index([createdBy])          // Find routes created by specific driver
```

**Migration Impact:** Existing routes will have `status = DRAFT` and `isPublished = false` by default.

### Trip
Added route relationship for linking trips to approved routes.

**New Fields:**
```prisma
routeId  String?  // Reference to approved route
```

**New Relationships:**
```prisma
route                  BusRoute?                 @relation(...)
transportNotifications TransportNotification[]   // All notifications for this trip
```

**New Indexes:**
```prisma
@@index([routeId])  // Find all trips for a specific route
```

### Student
Added notification relationship.

**New Relationships:**
```prisma
transportNotifications TransportNotification[]  // All transport notifications for student
```

### PickupPoint
Added notification relationship.

**New Relationships:**
```prisma
transportNotifications TransportNotification[]  // All notifications for this pickup point
```

---

## Migration Steps

### 1. Generate Migration
```bash
cd sms/backend
npx prisma migrate dev --name transport_approval_workflow
```

This will:
- Create migration SQL file
- Apply to development database
- Regenerate Prisma Client

### 2. Verify Migration
```bash
npx prisma migrate status
```

Expected output: "Database schema is up to date!"

### 3. Generate Prisma Client
```bash
npx prisma generate
```

### 4. Test Migration (Optional)
```bash
# Reset database and reapply all migrations
npx prisma migrate reset

# Or deploy to specific database
npx prisma migrate deploy
```

---

## Production Deployment Checklist

### Pre-Deployment
- [ ] Backup production database
- [ ] Test migration on staging environment
- [ ] Verify data integrity on staging
- [ ] Review migration SQL for performance impact

### Deployment
```bash
# 1. Backup production database
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# 2. Deploy migration
npx prisma migrate deploy

# 3. Verify migration status
npx prisma migrate status

# 4. Generate Prisma client
npx prisma generate

# 5. Restart application
pm2 restart sms-backend
```

### Post-Deployment
- [ ] Verify existing routes still accessible
- [ ] Verify existing trips still functional
- [ ] Check API endpoints respond correctly
- [ ] Monitor error logs for 30 minutes

---

## Rollback Plan

If issues arise, rollback using:

```sql
-- Remove new tables
DROP TABLE IF EXISTS transport_notifications CASCADE;
DROP TABLE IF EXISTS route_submissions CASCADE;

-- Remove new columns from bus_routes
ALTER TABLE bus_routes 
  DROP COLUMN IF EXISTS status,
  DROP COLUMN IF EXISTS created_by,
  DROP COLUMN IF EXISTS is_published,
  DROP COLUMN IF EXISTS published_at,
  DROP COLUMN IF EXISTS rejection_notes;

-- Remove new column from trips
ALTER TABLE trips DROP COLUMN IF EXISTS route_id;

-- Remove new enums
DROP TYPE IF EXISTS "RouteStatus";
DROP TYPE IF EXISTS "NotificationType";
```

Then restore from backup:
```bash
psql $DATABASE_URL < backup_TIMESTAMP.sql
```

---

## Data Migration Notes

### Existing Routes
All existing `BusRoute` records will:
- Have `status = "DRAFT"` (default)
- Have `isPublished = false` (default)
- Have `createdBy = null` (no historical data available)
- Continue functioning normally

**Post-Migration Action Required:**
Principals should review existing routes and either:
1. Set `status = "APPROVED"` and `isPublished = true` for active routes
2. Leave as `DRAFT` and have drivers resubmit for formal approval

### Existing Trips
All existing `Trip` records will:
- Have `routeId = null` (optional field)
- Continue functioning normally
- Use `routeName` field for display (not deprecated)

**No Action Required:** Existing trips remain valid.

---

## Performance Considerations

### New Indexes
All new indexes are optimized for query patterns:
- `route_submissions(status)` - Fast filtering by approval status
- `route_submissions(submittedBy)` - Driver's submission history
- `bus_routes(schoolId, status)` - Principal route management
- `bus_routes(createdBy)` - Driver route ownership
- `trips(routeId)` - Route usage tracking
- `transport_notifications(studentId, sentAt)` - Notification history
- `transport_notifications(tripId)` - Trip notification lookup

### Storage Impact
- **RouteSubmission:** ~200 bytes per route submission
- **TransportNotification:** ~300 bytes per notification
- Estimated for 1000 students with 2 trips/day: ~600KB/day notifications

### Query Performance
All queries remain fast:
- Existing route lookups: No impact (indexed on schoolId)
- New route approval queries: Sub-millisecond with new indexes
- Notification queries: Sub-millisecond with compound indexes

---

## Schema Validation

After migration, verify schema integrity:

```bash
npx prisma validate
```

Expected output: "The schema is valid ✔"

---

## Testing Checklist

After migration, test:

### Database Level
- [ ] Can create new BusRoute with status=DRAFT
- [ ] Can create RouteSubmission
- [ ] Can create TransportNotification with unique constraint
- [ ] Cannot create duplicate notification for same trip+student+pickup+type
- [ ] Foreign key constraints work (cascade deletes)

### Application Level
- [ ] Existing driver API endpoints work
- [ ] Existing principal API endpoints work
- [ ] Existing trip tracking works
- [ ] WebSocket broadcasting works

---

## Questions & Support

For issues or questions, contact the development team or refer to:
- Prisma Documentation: https://www.prisma.io/docs
- Project Architecture Document: `TRANSPORT_ARCHITECTURE_ASSESSMENT.md`

---

**Migration Status:** ✅ Schema Ready - Awaiting Application Implementation
