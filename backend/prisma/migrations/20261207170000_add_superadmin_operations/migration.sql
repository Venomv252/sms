CREATE TABLE "platform_notifications" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'INFO',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "platform_notifications_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "platform_notifications_isRead_createdAt_idx" ON "platform_notifications"("isRead", "createdAt");

CREATE TABLE "platform_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "description" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "platform_settings_key_key" ON "platform_settings"("key");
CREATE INDEX "platform_settings_category_idx" ON "platform_settings"("category");

CREATE TABLE "platform_issues" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "module" TEXT,
    "errorCode" TEXT,
    "severity" TEXT NOT NULL DEFAULT 'HIGH',
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "requestMethod" TEXT,
    "requestPath" TEXT,
    "statusCode" INTEGER,
    "userId" TEXT,
    "userRole" TEXT,
    "schoolId" TEXT,
    "metadata" JSONB,
    "resolution" TEXT,
    "resolvedBy" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "platform_issues_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "platform_issues_status_severity_createdAt_idx" ON "platform_issues"("status", "severity", "createdAt");
CREATE INDEX "platform_issues_schoolId_createdAt_idx" ON "platform_issues"("schoolId", "createdAt");
CREATE INDEX "platform_issues_module_createdAt_idx" ON "platform_issues"("module", "createdAt");
ALTER TABLE "platform_issues" ADD CONSTRAINT "platform_issues_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "schools"("id") ON DELETE SET NULL ON UPDATE CASCADE;
