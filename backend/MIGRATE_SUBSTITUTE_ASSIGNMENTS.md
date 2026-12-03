# Database Migration: Substitute Assignments

## Overview
This migration adds the `substitute_assignments` table to support assigning substitute teachers to classes when regular teachers are absent.

## Changes Made to Schema
1. Added `SubstituteAssignment` model with fields:
   - `date` (DateTime) - The date of the substitute assignment
   - `classId` (String) - Reference to the class
   - `substituteTeacherId` (String) - Reference to the substitute teacher
   - `reason` (String) - Reason for the absence
   - `notes` (String, optional) - Additional notes
   - Unique constraint on `classId` and `date` (one substitute per class per day)
   - Index on `substituteTeacherId` and `date` for quick lookups

2. Updated `Class` model to include `substituteAssignments` relation

3. Updated `Teacher` model to include `substituteAssignments` relation

## Run Migration

### Step 1: Navigate to Backend Directory
```powershell
cd sms\backend
```

### Step 2: Create Migration
```powershell
npx prisma migrate dev --name add_substitute_assignments
```

This will:
- Create a new migration file
- Apply the migration to your database
- Regenerate Prisma Client

### Step 3: Verify Migration
```powershell
npx prisma studio
```

Open Prisma Studio and verify that the `substitute_assignments` table exists with the correct columns.

## Alternative: Push Schema (Development Only)
If you're in development and want to sync without creating a migration:

```powershell
npx prisma db push
```

**Warning:** This skips migration history. Use `migrate dev` for production-ready migrations.

## Rollback (If Needed)
To rollback the migration:

```powershell
npx prisma migrate resolve --rolled-back <migration_name>
```

Then manually drop the table:

```sql
DROP TABLE IF EXISTS substitute_assignments CASCADE;
```

## Table Structure
```sql
CREATE TABLE substitute_assignments (
  id TEXT PRIMARY KEY,
  date TIMESTAMP NOT NULL,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  substitute_teacher_id TEXT NOT NULL REFERENCES teachers(id),
  reason TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(class_id, date)
);

CREATE INDEX idx_substitute_assignments_teacher_date 
  ON substitute_assignments(substitute_teacher_id, date);
```

## Testing the Migration

### 1. Check Table Exists
```sql
SELECT * FROM substitute_assignments LIMIT 1;
```

### 2. Test Insert
```sql
INSERT INTO substitute_assignments (id, date, class_id, substitute_teacher_id, reason, notes, created_at, updated_at)
VALUES (
  gen_random_uuid(),
  CURRENT_DATE,
  '<valid_class_id>',
  '<valid_teacher_id>',
  'Sick Leave',
  'Please review lesson plan in folder',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
);
```

### 3. Test Unique Constraint
Try inserting the same class_id and date - should fail.

## Post-Migration Steps

1. ✅ Restart backend server
2. ✅ Clear browser cache
3. ✅ Test substitute assignment creation from Accountant dashboard
4. ✅ Verify teacher sees substitute classes in their class list
5. ✅ Verify substitute banner appears on Teacher Attendance page

## Troubleshooting

### Error: "Column does not exist"
- Run `npx prisma generate` to regenerate Prisma Client
- Restart the backend server

### Error: "Relation does not exist"
- Check that you're connected to the correct database
- Run `npx prisma db push` to sync schema

### Error: "Migration failed"
- Check database connection in `.env`
- Ensure no conflicting constraints
- Review migration SQL in `prisma/migrations/` folder

## Support
If you encounter issues:
1. Check Prisma logs: `npx prisma migrate status`
2. Review recent migrations: `ls prisma/migrations/`
3. Validate schema: `npx prisma validate`
