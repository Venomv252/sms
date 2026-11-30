# Seed Data Instructions

## Overview
This directory contains seed scripts to populate the database with test data for development and testing purposes.

## Available Seed Scripts

### 1. `seed-driver-features.js` ✨ NEW
Comprehensive seed for Driver Dashboard features testing.

**What it creates:**
- 1 Test School (Greenwood International School)
- 1 Principal user
- 2 Drivers (1 with mandatory password change)
- 2 Parents (1 with 2 children, 1 with 1 child)
- 3 Students with transport assignments
- 2 Buses with realistic GPS coordinates
- 2 Routes with pickup points
- Emergency contacts for drivers
- Active trips for nearby bus testing

**Usage:**
```bash
cd backend
node seed-driver-features.js
```

**Test Accounts:**

| Role | Email | Password | Notes |
|------|-------|----------|-------|
| Principal | principal@greenwood-test.edu | Principal@123 | Full access |
| Driver 1 | suresh.patel@greenwood-test.edu | TempPass@123 | ⚠️ **Must change password on first login** |
| Driver 2 | ramesh.kumar@greenwood-test.edu | Driver@123 | Regular driver account |
| Parent 1 | rajesh.sharma@example.com | Parent@123 | Has 2 children (Aarav & Ananya) |
| Parent 2 | priya.reddy@example.com | Parent@123 | Has 1 child (Arjun) |

**What to Test:**

1. **Mandatory Password Change Flow**
   - Login as driver1 (suresh.patel@greenwood-test.edu)
   - Should be forced to change password
   - Cannot access dashboard until password is changed

2. **Parent Multi-Child Selection**
   - Login as parent1 (rajesh.sharma@example.com)
   - Navigate to "Bus & Commute Tracker"
   - Should see 2 children (Aarav and Ananya)
   - Select both and view transport info side-by-side

3. **Driver Emergency Contacts**
   - Login as any driver
   - Navigate to "Emergency Assistance" → "Personal Emergency Contacts"
   - View, add, edit, delete contacts
   - Test 5-contact limit

4. **Nearby Buses Feature**
   - Login as any driver
   - Navigate to "Emergency Assistance" → "Nearby School Buses"
   - Click "Find Nearby Buses" (allow location access)
   - Should show other school buses within 10km

5. **Police Station Finder**
   - Login as any driver
   - Navigate to "Emergency Assistance" → "Nearest Police Stations"
   - Click "Find Police Stations" (allow location access)
   - Uses OpenStreetMap/Nominatim to find nearby stations

**GPS Test Coordinates:**
- Bus 1 (BUS-14): 12.9116°N, 77.6473°E (HSR Layout, Bangalore)
- Bus 2 (BUS-22): 12.9352°N, 77.6245°E (Koramangala, Bangalore)
- Distance: ~7 km apart (ideal for nearby bus testing)

---

### 2. `seed-company-employees.js`
Seeds company employee data (existing script).

**Usage:**
```bash
cd backend
node seed-company-employees.js
```

---

## Prerequisites

1. **Database must be running:**
   ```bash
   # Ensure PostgreSQL is running and accessible
   ```

2. **Environment variables configured:**
   ```bash
   # Check .env file has correct DATABASE_URL
   DATABASE_URL="postgresql://user:password@localhost:5432/school_erp"
   ```

3. **Prisma schema is up to date:**
   ```bash
   cd backend
   npx prisma generate
   npx prisma db push
   # or
   npx prisma migrate dev
   ```

---

## Database Migration (Required Before Seeding)

The driver features seed requires these schema changes:

```bash
cd backend

# Generate Prisma client with new models
npx prisma generate

# Apply schema changes to database
npx prisma db push
# or for production-ready migrations:
npx prisma migrate dev --name add_driver_features
```

**New Schema Elements:**
- `User.mustChangePassword` (Boolean)
- `User.lastPasswordChange` (DateTime?)
- `DriverEmergencyContact` model (new table)
- `Driver.personalEmergencyContacts` relation

---

## Clearing Test Data

To remove all seeded data and start fresh:

```bash
cd backend

# Option 1: Reset entire database (WARNING: Deletes ALL data)
npx prisma migrate reset

# Option 2: Manual cleanup (safer)
# Connect to your database and run:
# DELETE FROM "driver_emergency_contacts";
# DELETE FROM "student_route_assignments";
# DELETE FROM "trips";
# DELETE FROM "pickup_points";
# DELETE FROM "bus_routes";
# DELETE FROM "students";
# DELETE FROM "parents";
# DELETE FROM "drivers";
# DELETE FROM "buses";
# DELETE FROM "users" WHERE email LIKE '%@greenwood-test.edu' OR email LIKE '%@example.com';
# DELETE FROM "schools" WHERE email = 'admin@greenwood-test.edu';
```

---

## Troubleshooting

**Error: "Invalid prisma.X invocation"**
- Run `npx prisma generate` to regenerate Prisma client
- Ensure your schema.prisma matches the seed script expectations

**Error: "Unique constraint failed"**
- Data already exists. Clear existing test data first.
- Or use `upsert` instead of `create` in seed script

**Error: "Foreign key constraint failed"**
- Ensure parent records are created before child records
- Check that schoolId, userId, etc. exist

**Error: "Cannot find module '@prisma/client'"**
- Run `npm install` in backend directory
- Run `npx prisma generate`

---

## Important Notes

⚠️ **FOR DEVELOPMENT/TESTING ONLY**
- Never run seed scripts in production
- Test passwords are intentionally simple
- GPS coordinates are real Bangalore locations
- All data is fictional

✅ **Best Practices**
- Run seeds on a clean database
- Document any manual data modifications
- Keep seed scripts updated with schema changes
- Use environment checks to prevent production seeding

---

## Next Steps After Seeding

1. Start the backend server:
   ```bash
   cd backend
   npm run dev
   ```

2. Start the frontend:
   ```bash
   cd frontend
   npm run dev
   ```

3. Login with any test account and start testing!

4. Refer to `DRIVER_DASHBOARD_FIX_AND_UPGRADE_PLAN.md` for detailed test cases.

---

**Last Updated:** November 30, 2026  
**Seed Version:** 1.0.0
