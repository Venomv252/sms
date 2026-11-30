# Quick Start Guide - Testing Driver Dashboard

## Step 1: Verify Database Migration

```bash
cd backend
npx prisma db push
npx prisma generate
```

## Step 2: Run Seed Script

```bash
node seed-driver-features.js
```

**Expected Output:**
```
🌱 Starting seed for Driver Dashboard features...
📚 Creating school...
✓ School created: Greenwood International School
👔 Creating principal user...
✓ Principal user created: principal@greenwood-test.edu
🚌 Creating buses...
...
✅ Seed completed successfully!
```

## Step 3: Verify Seed Data

Connect to your database and verify:

```sql
-- Check if users were created
SELECT email, role, "firstName", "lastName" FROM users WHERE role = 'DRIVER';

-- Check if driver profiles were created
SELECT d.id, d."employeeId", d."licenseNumber", d."userId", u.email 
FROM drivers d 
JOIN users u ON d."userId" = u.id;

-- Should return 2 drivers:
-- suresh.patel@greenwood-test.edu (must change password)
-- ramesh.kumar.driver@greenwood-test.edu (regular)
```

## Step 4: Start Backend & Frontend

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

## Step 5: Login as Driver

### Option 1: Driver with Mandatory Password Change
1. Go to http://localhost:5173
2. Login:
   - **Username:** `suresh.patel`
   - **Password:** `TempPass@123`
3. You should be redirected to change password page
4. Change password (must have: 8+ chars, uppercase, lowercase, number)
5. After changing, login again with NEW password
6. Should see Driver Dashboard

### Option 2: Regular Driver
1. Go to http://localhost:5173
2. Login:
   - **Username:** `ramesh.kumar.driver`
   - **Password:** `Driver@123`
3. Should see Driver Dashboard immediately

## Troubleshooting

### Error: "Driver profile not found"

**Cause:** User doesn't have a Driver record linked

**Solution:**
1. Check which user you logged in as
2. Verify it's one of the driver accounts above
3. Run this SQL to verify linkage:
   ```sql
   SELECT u.email, u.role, d.id as driver_id
   FROM users u
   LEFT JOIN drivers d ON u.id = d."userId"
   WHERE u.email IN (
     'suresh.patel@greenwood-test.edu',
     'ramesh.kumar.driver@greenwood-test.edu'
   );
   ```
4. Both should have a `driver_id` value (not NULL)

### Error: "Invalid credentials"

**Cause:** Wrong email or password

**Solution:**
- Double-check email and password from seed output
- Email is case-sensitive
- Password is case-sensitive

### Error: "Network Error" or "Failed to fetch"

**Cause:** Backend not running or wrong URL

**Solution:**
1. Check backend is running: `http://localhost:5000/health`
2. Check frontend `.env` has correct API URL:
   ```
   VITE_API_URL=http://localhost:5000
   ```

### Database Connection Error

**Cause:** PostgreSQL not running or wrong credentials

**Solution:**
1. Start PostgreSQL
2. Check `.env` file in backend:
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/school_erp"
   ```
3. Test connection:
   ```bash
   cd backend
   npx prisma studio
   ```

## Test Parent Dashboard

### Parent with 2 Children (Siblings)
- **Username:** `rajesh.sharma`
- **Password:** `Parent@123`
- **Children:** Aarav (Grade 10-B), Ananya (Grade 8-A)
- **Route:** Both on Bus 14 (HSR Layout route)

### Parent with 1 Child
- **Username:** `priya.reddy`
- **Password:** `Parent@123`
- **Child:** Arjun (Grade 9-C)
- **Route:** Bus 22 (Koramangala route)

**What to Test:**
1. Navigate to "Bus & Commute Tracker"
2. See student selector with checkboxes
3. Select/deselect children
4. View transport info for each selected child
5. See bus details, driver info, route, pickup point

## Test Features

### 1. Mandatory Password Change (Driver 1)
- Login with username: `suresh.patel` / password: `TempPass@123`
- Should force password change
- Cannot access dashboard until changed
- After change, old password should not work

### 2. Settings Password Change (Driver 2)
- Login with username: `ramesh.kumar.driver` / password: `Driver@123`
- Click Settings icon (gear) in header
- Go to Password tab
- Change password voluntarily
- Verify new password works

### 3. Emergency Contacts (Any Driver)
- Navigate to "Emergency Assistance"
- Click "Personal Emergency Contacts" tab
- View existing contacts (seed created some)
- Add new contact (test 5-contact limit)
- Edit contact
- Delete contact

### 4. Nearby Buses (Any Driver)
- Navigate to "Emergency Assistance"
- Click "Nearby School Buses" tab
- Click "Find Nearby Buses"
- Allow location permission
- Should see other school buses within 10km
- **Note:** Results depend on your actual location vs seed GPS coordinates

### 5. Police Stations (Any Driver)
- Navigate to "Emergency Assistance"
- Click "Nearest Police Stations" tab
- Click "Find Police Stations"
- Allow location permission
- Should see nearby police stations (from OpenStreetMap)
- Click "Directions" to open Google Maps

### 6. Parent Multi-Child Selection
- Login with username: `rajesh.sharma` / password: `Parent@123`
- Navigate to "Bus & Commute Tracker"
- See 2 children: Aarav and Ananya
- Select/deselect with checkboxes
- View transport info side-by-side

## GPS Coordinates Reference

The seed uses real Bangalore locations:

| Item | Location | Coordinates | Notes |
|------|----------|-------------|-------|
| Bus 14 | HSR Layout | 12.9116°N, 77.6473°E | Driver: Suresh |
| Bus 22 | Koramangala | 12.9352°N, 77.6245°E | Driver: Ramesh |
| Distance | Between buses | ~7 km | Good for nearby bus testing |

**For Nearby Bus Testing:**
- If testing from Bangalore, results should be realistic
- If testing from elsewhere, may need to simulate location in browser dev tools

## Browser Location Simulation (Chrome)

1. Open Chrome DevTools (F12)
2. Click menu (⋮) → More tools → Sensors
3. Under "Location", select "Other..." or choose a preset
4. Enter coordinates:
   - **HSR Layout:** 12.9116, 77.6473
   - **Koramangala:** 12.9352, 77.6245
5. Test "Nearby Buses" or "Police Stations" features

## Common Issues & Solutions

### "No active trip" message
- **Normal** - Seed creates trips but they may have ended
- Seed creates trips that started 25-30 minutes ago
- If more than 1 hour passed, trips may show as old
- **Solution:** Click "Start Trip" to create new active trip

### "No route assigned" error
- Seed assigns routes to both drivers
- If error persists, check database:
  ```sql
  SELECT * FROM bus_routes WHERE "driverId" IS NOT NULL;
  ```

### Empty emergency contacts
- Seed should create 2 contacts for Driver 1, 3 for Driver 2
- If empty, re-run seed script
- **Important:** Seed uses `upsert` for some models, so safe to re-run

### Transport info not showing for student
- Check student has route assignment:
  ```sql
  SELECT s.*, sra.*
  FROM students s
  JOIN student_route_assignments sra ON s.id = sra."studentId"
  WHERE sra."isActive" = true;
  ```

## Next Steps After Testing

1. ✅ Verify all 10 test scenarios from `INTEGRATION_TEST_PLAN.md`
2. ✅ Check responsive design (mobile, tablet, desktop)
3. ✅ Test error scenarios (no internet, wrong data, etc.)
4. ✅ Verify security (logout, session timeout, etc.)
5. ✅ Sign off on `INTEGRATION_TEST_PLAN.md`
6. ✅ Prepare for staging deployment

## Support

If you encounter issues:
1. Check this guide first
2. Review `INTEGRATION_TEST_PLAN.md` for detailed test cases
3. Check `PROJECT_COMPLETION_REPORT.md` for comprehensive documentation
4. Review backend logs for API errors
5. Check browser console for frontend errors

---

**Last Updated:** November 30, 2026  
**Version:** 1.0
