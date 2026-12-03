# Permission Troubleshooting Guide

## "Insufficient Permissions" Error

If you're seeing this error when accessing Class Management or Subject Management as an Accountant, follow these steps:

### Step 1: Verify User Role

1. Open Browser Developer Tools (F12)
2. Go to **Console** tab
3. Type: `JSON.parse(sessionStorage.getItem('sms_authenticated_user'))`
4. Press Enter
5. Check the output - you should see:
   ```json
   {
     "id": "...",
     "role": "ACCOUNTANT",  // ← Should be "ACCOUNTANT"
     "schoolId": "...",
     ...
   }
   ```

**If the role is NOT "ACCOUNTANT":**
- You're logged in with the wrong account
- Logout and login with an Accountant account

### Step 2: Check API Request

1. In Developer Tools, go to **Network** tab
2. Try to access Class Management again
3. Look for the failed request (usually shows in red)
4. Click on it
5. Check the **Response** tab
6. You should see the error message with details:
   ```json
   {
     "status": "error",
     "message": "Insufficient permissions. Required role: ..., Your role: ...",
     "requiredRoles": ["SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"],
     "userRole": "YOUR_ACTUAL_ROLE"
   }
   ```

### Step 3: Verify Token

1. In Console, type: `sessionStorage.getItem('sms_access_token')`
2. If this returns `null`:
   - Your session expired
   - Logout and login again

### Step 4: Check Backend Logs

If you're running the backend locally:
1. Look at the terminal where `npm run dev` is running
2. Check for any error messages when you access the API
3. The enhanced error message will now show which role is required vs which role you have

### Common Causes & Solutions

#### Cause 1: Wrong Account Type
**Symptom:** Role shows as "STUDENT", "PARENT", "TEACHER", etc.
**Solution:** Logout and login with an Accountant account

#### Cause 2: Expired Token
**Symptom:** 401 Unauthorized error
**Solution:** Logout and login again

#### Cause 3: Missing Role in Database
**Symptom:** Role is undefined or null
**Solution:** 
1. Check the database
2. Verify the user record has `role = 'ACCOUNTANT'`
3. If not, update the database:
   ```sql
   UPDATE users SET role = 'ACCOUNTANT' WHERE id = 'USER_ID_HERE';
   ```

#### Cause 4: Backend Route Not Registered
**Symptom:** 404 Not Found instead of 403 Forbidden
**Solution:**
1. Check `sms/backend/src/app.js`
2. Verify these lines exist:
   ```javascript
   import classesRoutes from "./routes/classes.routes.js";
   import subjectsRoutes from "./routes/subjects.routes.js";
   
   app.use("/api/classes", classesRoutes);
   app.use("/api/subjects", subjectsRoutes);
   ```
3. Restart the backend server

### Quick Test Script

Run this in the browser console to diagnose:

```javascript
// Check authentication
const user = JSON.parse(sessionStorage.getItem('sms_authenticated_user'));
const token = sessionStorage.getItem('sms_access_token');

console.log('=== AUTHENTICATION CHECK ===');
console.log('User:', user);
console.log('Has Token:', !!token);
console.log('Role:', user?.role);
console.log('School ID:', user?.schoolId);
console.log('User ID:', user?.id);

if (user?.role !== 'ACCOUNTANT') {
  console.error('❌ WRONG ROLE! Expected: ACCOUNTANT, Got:', user?.role);
  console.log('Solution: Logout and login with an Accountant account');
} else if (!token) {
  console.error('❌ NO TOKEN! Session expired');
  console.log('Solution: Logout and login again');
} else {
  console.log('✅ Authentication looks good!');
  console.log('If you still see errors, check the Network tab for API response details');
}
```

### Still Having Issues?

If none of the above solutions work:

1. **Clear Browser Storage:**
   ```javascript
   sessionStorage.clear();
   localStorage.clear();
   ```
   Then logout and login again.

2. **Check Database Records:**
   - Verify accountant user exists
   - Verify role is exactly 'ACCOUNTANT' (case-sensitive)
   - Verify schoolId is set

3. **Restart Backend Server:**
   ```bash
   cd sms/backend
   # Stop the server (Ctrl+C)
   npm run dev
   ```

4. **Check for CORS Issues:**
   - If frontend and backend are on different ports, verify CORS is configured
   - Check browser console for CORS-related errors

---

## Success Checklist

Before you can use Class Management:

- [ ] Backend server is running
- [ ] Frontend is running
- [ ] You're logged in as an Accountant (role = "ACCOUNTANT")
- [ ] You have a schoolId in your user profile
- [ ] Access token is present in sessionStorage
- [ ] Routes are registered in app.js
- [ ] No CORS errors in console
- [ ] API endpoints respond (check Network tab)

---

**If everything above checks out but you still see the error, please:**
1. Take a screenshot of the browser console
2. Take a screenshot of the Network tab showing the failed request
3. Share the backend logs
4. Report the issue with these details
