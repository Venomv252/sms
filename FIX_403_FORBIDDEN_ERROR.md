# Fix 403 Forbidden Errors

## Problem
You're seeing 403 (Forbidden) errors when trying to access:
- `/api/teachers`
- `/api/reachers` (typo in URL)

## Root Cause
The `/api/teachers` route didn't include ACCOUNTANT in its allowed roles.

## ✅ Solution Applied
Updated `sms/backend/src/routes/teachers.routes.js` to include ACCOUNTANT role.

## 🚀 Steps to Fix

### 1. Restart Backend Server
```powershell
# Navigate to backend
cd sms\backend

# Stop current server (Ctrl+C)

# Start server
npm run dev
```

### 2. Clear Browser Cache
Press `Ctrl+Shift+Delete` and clear:
- Cached images and files
- Cookies (optional but recommended)

Then reload the page: `Ctrl+Shift+R` (hard refresh)

### 3. Verify You're Logged In as ACCOUNTANT
Open browser console (F12) and run:
```javascript
const user = JSON.parse(sessionStorage.getItem('sms_authenticated_user'));
console.log('Role:', user?.role);
console.log('School ID:', user?.schoolId);
```

**Expected output:**
```
Role: ACCOUNTANT
School ID: <some-uuid>
```

If your role is NOT "ACCOUNTANT":
1. Logout
2. Login with an ACCOUNTANT account

### 4. Test the APIs
After restarting backend, the following should work:
- ✅ `/api/teachers` - Returns list of teachers
- ✅ `/api/classes` - Returns list of classes
- ✅ `/api/subjects` - Returns list of subjects
- ✅ `/api/substitute-assignments` - Returns substitute assignments

## 🔍 Additional Checks

### Check Backend Logs
Look for these in your terminal:
```
✓ Server running on port 3000
✓ Connected to database
```

### Check Route Registration
Verify in `sms/backend/src/app.js`:
```javascript
app.use("/api/classes", classesRoutes);
app.use("/api/subjects", subjectsRoutes);
app.use("/api/substitute-assignments", substituteAssignmentsRoutes);
app.use("/api/teachers", teacherRoutes);
```

### Manual API Test
```powershell
# Get your access token from browser
# Then test with curl
curl http://localhost:3000/api/teachers -H "Authorization: Bearer YOUR_TOKEN"
```

## ⚠️ Common Issues

### Issue 1: Backend not running
**Symptom:** Cannot connect to server
**Fix:** Start backend with `npm run dev`

### Issue 2: Wrong role
**Symptom:** 403 errors persist
**Fix:** Logout and login as ACCOUNTANT

### Issue 3: Stale cache
**Symptom:** Old errors still appear
**Fix:** Hard refresh: `Ctrl+Shift+R`

### Issue 4: Port conflict
**Symptom:** Backend won't start
**Fix:** Kill process on port 3000:
```powershell
netstat -ano | findstr :3000
taskkill /PID <process_id> /F
```

## ✅ Verification Checklist

After completing the steps above:
- [ ] Backend server is running without errors
- [ ] Browser cache cleared
- [ ] Logged in as ACCOUNTANT role
- [ ] Can access Substitute Teachers page
- [ ] No 403 errors in browser console
- [ ] Can see teachers dropdown in forms
- [ ] Can create substitute assignment

## 📞 Still Having Issues?

If errors persist:
1. Check if backend is running: `http://localhost:3000/api/health`
2. Review backend terminal for error messages
3. Verify database connection in `.env`
4. Try restarting your computer (clears all ports/processes)

## Summary
**Main Fix:** Added ACCOUNTANT to allowed roles in teachers route
**Action Required:** Restart backend server and clear browser cache
