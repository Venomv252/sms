-- AlterEnum: Add new audit actions
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LOGIN_FAILED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'PASSWORD_CHANGE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'PASSWORD_RESET';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'PASSWORD_RESET_REQUEST';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'SESSION_REVOKED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'SUSPEND';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'ACTIVATE';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'ACCESS_DENIED';
ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'EXPORT';

-- Step 1: Add new columns with nullable constraints first
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "actorUserId" TEXT;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "actorName" TEXT;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "actorRole" TEXT;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "actorEmail" TEXT;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "module" TEXT;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "description" TEXT;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "beforeState" JSONB;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "afterState" JSONB;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "requestId" TEXT;
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "status" TEXT DEFAULT 'SUCCESS';
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "errorMessage" TEXT;

-- Step 2: Migrate existing data from old schema to new schema
UPDATE "audit_logs" 
SET 
  "actorUserId" = "userId",
  "actorName" = COALESCE(
    (SELECT "firstName" || ' ' || "lastName" FROM "users" WHERE "users"."id" = "audit_logs"."userId"),
    'Unknown User'
  ),
  "actorRole" = COALESCE(
    (SELECT "role"::text FROM "users" WHERE "users"."id" = "audit_logs"."userId"),
    'UNKNOWN'
  ),
  "actorEmail" = (SELECT "email" FROM "users" WHERE "users"."id" = "audit_logs"."userId"),
  "description" = CONCAT(
    action::text, 
    ' on ', 
    COALESCE("entityType", 'unknown entity'),
    COALESCE(' (ID: ' || "entityId" || ')', '')
  ),
  "beforeState" = CASE 
    WHEN "changes" IS NOT NULL AND jsonb_typeof("changes") = 'object' 
    THEN "changes"->'before' 
    ELSE NULL 
  END,
  "afterState" = CASE 
    WHEN "changes" IS NOT NULL AND jsonb_typeof("changes") = 'object' 
    THEN "changes"->'after' 
    ELSE NULL 
  END
WHERE "actorUserId" IS NULL;

-- Step 3: Make actorUserId, actorName, actorRole, and description NOT NULL
ALTER TABLE "audit_logs" ALTER COLUMN "actorUserId" SET NOT NULL;
ALTER TABLE "audit_logs" ALTER COLUMN "actorName" SET NOT NULL;
ALTER TABLE "audit_logs" ALTER COLUMN "actorRole" SET NOT NULL;
ALTER TABLE "audit_logs" ALTER COLUMN "description" SET NOT NULL;

-- Step 4: Drop old columns
ALTER TABLE "audit_logs" DROP COLUMN IF EXISTS "userId";
ALTER TABLE "audit_logs" DROP COLUMN IF EXISTS "changes";

-- Step 5: Drop old indexes
DROP INDEX IF EXISTS "audit_logs_userId_createdAt_idx";
DROP INDEX IF EXISTS "audit_logs_schoolId_createdAt_idx";

-- Step 6: Create new optimized indexes
CREATE INDEX IF NOT EXISTS "audit_logs_createdAt_idx" ON "audit_logs"("createdAt" DESC);
CREATE INDEX IF NOT EXISTS "audit_logs_actorUserId_createdAt_idx" ON "audit_logs"("actorUserId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "audit_logs_schoolId_createdAt_idx" ON "audit_logs"("schoolId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "audit_logs_action_createdAt_idx" ON "audit_logs"("action", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "audit_logs_module_createdAt_idx" ON "audit_logs"("module", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "audit_logs_status_createdAt_idx" ON "audit_logs"("status", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "audit_logs_actorRole_createdAt_idx" ON "audit_logs"("actorRole", "createdAt" DESC);
