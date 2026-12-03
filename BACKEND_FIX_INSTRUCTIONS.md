# Fix "Insufficient Permissions" Error

## Problem
The error message shows:
```
Insufficient permissions. Required role: SUPER_ADMIN, DIRECTOR, PRINCIPAL, MANAGEMENT. 
Your role: ACCOUNTANT
```

However, the backend code **already includes ACCOUNTANT** in all routes. This is a **stale backend server** issue.

## Solution: Restart the Backend Server

### Step 1: Stop the Backend
1. Open your terminal/PowerShell
2. Navigate to the backend directory:
   ```powershell
   cd sms\backend
   ```
3. If the server is running, press `Ctrl+C` to stop it

### Step 2: Clear Node Modules Cache (Optional but Recommended)
```powershell
# Delete node_modules/.cache if it exists
Remove-Item -Recurse -Force node_modules\.cache -ErrorAction SilentlyContinue
```

### Step 3: Restart the Backend Server
```powershell
npm run dev
```

Or if you're using the start script:
```powershell
npm start
```

### Step 4: Verify Backend is Running
You should see output like:
```
Server running on port 3000
Connected to database
```

### Step 5: Clear Browser Cache and Reload
1. Open your browser
2. Press `Ctrl+Shift+Delete` (or `Cmd+Shift+Delete` on Mac)
3. Clear "Cached images and files"
4. Reload the page (`Ctrl+R` or `F5`)

### Step 6: Test the Feature
1. Make sure you're logged in as **ACCOUNTANT** role
2. Navigate to Subject Management or Class Management
3. The page should load without errors

## Verification

### Check Current Routes
The backend routes in `sms/backend/src/routes/subjects.routes.js` have:

```javascript
// GET /api/subjects
allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT", "TEACHER", "STUDENT")

// POST /api/subjects
allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT")

// PATCH /api/subjects/:id
allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT")

// DELETE /api/subjects/:id
allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT")
```

Similarly, `sms/backend/src/routes/classes.routes.js` has ACCOUNTANT in all routes.

## If Error Persists

### Check Your Role
Run this in browser console:
```javascript
const user = JSON.parse(sessionStorage.getItem('sms_authenticated_user'));
console.log('Your role:', user?.role);
console.log('School ID:', user?.schoolId);
```

If `user.role` is not `"ACCOUNTANT"`, you need to:
1. Logout
2. Login with an ACCOUNTANT account

### Check Backend Logs
Look at the terminal where the backend is running. You should see:
- API requests being logged
- Any error messages

### Manual Route Check
Test the API directly with curl or Postman:

```bash
# Get your access token from browser console
# Then test the API
curl -X GET http://localhost:3000/api/subjects \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

If you get a 403 error, the backend didn't restart properly.

## Summary
1. ✅ Backend code is correct (ACCOUNTANT already included)
2. ✅ Frontend CSS updated to simple/subtle design
3. ⚠️ Backend server needs restart to apply changes
4. ⚠️ Browser cache should be cleared
