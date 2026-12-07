# Password Update Flow - Test Plan

## Overview
This document outlines the testing requirements for the fixed password update flow in the School Management System.

## Changes Made

### 1. ChangePassword Component (`frontend/src/components/ChangePassword.jsx`)
- **Before**: Called `clearApiSession()` and `navigate()` directly after password update
- **After**: Triggers `sms:session-expired` event to use the app-wide logout mechanism
- **Benefit**: Proper cleanup of all authentication state, consistent with existing logout flow

### 2. LoginPage Component (`frontend/src/components/LoginPage.jsx`)
- **Added**: Success message display from sessionStorage
- **Purpose**: Show password change success notification after redirect to login
- **Auto-dismissal**: Message disappears after 10 seconds

### 3. LoginPage CSS (`frontend/src/components/LoginPage.css`)
- **Added**: `.login-success` class for success notification styling
- **Matches**: Existing `.login-error` pattern with green theme

## Test Scenarios

### Scenario 1: Mandatory First-Login Password Change
**Prerequisites:**
- User account with `mustChangePassword` flag set to true
- User has never changed their temporary password

**Test Steps:**
1. Navigate to `/login`
2. Enter username and temporary password
3. Click "Sign In"
4. **Verify**: User is redirected to `/change-password`
5. **Verify**: Page shows "Change Your Password" title
6. **Verify**: Current password field is NOT displayed (mandatory mode)
7. Enter new password that meets requirements:
   - At least 8 characters
   - One uppercase letter
   - One lowercase letter
   - One number
8. Enter matching confirmation password
9. Click "Change Password"
10. **Verify**: Success message appears: "Password Changed Successfully!"
11. **Wait 2 seconds**
12. **Verify**: User is redirected to `/login`
13. **Verify**: Green success banner displays: "Password updated successfully. Please log in with your new password."
14. **Verify**: Session is completely cleared (check browser DevTools > Application > Session Storage)
15. Enter username and **old password**
16. Click "Sign In"
17. **Verify**: Login fails with error message
18. Enter username and **new password**
19. Click "Sign In"
20. **Verify**: Login succeeds and user is redirected to their role dashboard

**Expected Results:**
- ✅ Password update waits for backend confirmation
- ✅ All authentication data is cleared (access token, refresh token, user state)
- ✅ Success message appears on login page
- ✅ Old password no longer works
- ✅ New password allows successful login
- ✅ User cannot access protected routes with stale authentication

### Scenario 2: Normal Password Change (from Settings)
**Prerequisites:**
- User is logged in with normal account (not requiring password change)
- User navigates to Settings page

**Test Steps:**
1. Log in with valid credentials
2. Navigate to Settings page
3. Click on "Password" tab
4. **Verify**: "Change Password" form is displayed
5. **Verify**: Current password field IS displayed (non-mandatory mode)
6. Enter **incorrect** current password
7. Enter new password
8. Enter matching confirmation password
9. Click "Change Password"
10. **Verify**: Error message is displayed (backend rejects incorrect current password)
11. **Verify**: User session is NOT cleared
12. Enter **correct** current password
13. Enter new password that meets requirements
14. Enter matching confirmation password
15. Click "Change Password"
16. **Verify**: Success message appears
17. **Wait 2 seconds**
18. **Verify**: User is redirected to `/login`
19. **Verify**: Green success banner displays
20. Enter username and **new password**
21. Click "Sign In"
22. **Verify**: Login succeeds

**Expected Results:**
- ✅ Failed password update does NOT clear session
- ✅ Successful password update clears session
- ✅ User must re-authenticate with new password
- ✅ Current password validation works correctly

### Scenario 3: Password Validation
**Test Steps:**
1. Navigate to password change page
2. Try passwords that don't meet requirements:
   - "short" (too short)
   - "alllowercase123" (no uppercase)
   - "ALLUPPERCASE123" (no lowercase)
   - "NoNumbers" (no number)
3. **Verify**: Change Password button is disabled
4. **Verify**: Password requirements show red X for failed criteria
5. Enter password meeting all requirements: "SecurePass123"
6. **Verify**: All requirements show green check marks
7. **Verify**: Change Password button is enabled
8. Enter mismatched confirmation: "DifferentPass123"
9. Click "Change Password"
10. **Verify**: Error message: "Passwords do not match"
11. **Verify**: Session is NOT cleared

**Expected Results:**
- ✅ Validation prevents submission of weak passwords
- ✅ Visual feedback shows password strength requirements
- ✅ Mismatch error doesn't trigger logout

### Scenario 4: API Failure Handling
**Test Steps:**
1. Simulate network failure (disconnect internet or use browser DevTools Network throttling)
2. Attempt to change password
3. **Verify**: Error message is displayed
4. **Verify**: User session is NOT cleared
5. **Verify**: User can still navigate and use the application
6. Restore network connection
7. Attempt password change again
8. **Verify**: Change succeeds with normal flow

**Expected Results:**
- ✅ API failures don't trigger logout
- ✅ User can retry after failure
- ✅ Error messages are user-friendly

### Scenario 5: Session Expired Event Mechanism
**Test Steps:**
1. Open browser DevTools Console
2. Navigate to password change page
3. Enter valid password change data
4. Add event listener in console:
   ```javascript
   window.addEventListener('sms:session-expired', () => {
     console.log('Session expired event fired');
   });
   ```
5. Click "Change Password"
6. **Verify**: Console shows "Session expired event fired" after 2 seconds
7. **Verify**: User is redirected to `/login`

**Expected Results:**
- ✅ `sms:session-expired` event is triggered
- ✅ App-wide logout mechanism is invoked
- ✅ Redirect happens automatically

## Security Verification

### Authentication State Cleanup
Check that ALL of the following are cleared after password change:
- `sessionStorage.getItem('sms_authenticated_user')` → null
- `sessionStorage.getItem('sms_access_token')` → null
- `sessionStorage.getItem('sms_refresh_token')` → null
- `sessionStorage.getItem('sms_active_school_id')` → null

### Route Protection
After password change, verify that:
1. Direct navigation to protected routes redirects to `/login`
2. No API calls succeed with old token
3. Browser back button doesn't restore authenticated state

## Performance Verification

### Timing
- Success screen displays for exactly 2 seconds before redirect
- Success notification auto-dismisses after 10 seconds on login page
- No race conditions between session clearing and redirect

### User Experience
- Loading states are shown during API call
- Success/error messages are clear and actionable
- Form is disabled during submission (prevents double-submit)

## Browser Compatibility
Test on:
- [ ] Chrome/Edge (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Mobile browsers (Chrome Android, Safari iOS)

## Rollback Plan
If issues are discovered:
1. The changes are localized to 3 files
2. Git revert can restore previous behavior
3. No database migrations are involved
4. No breaking API changes

## Success Criteria
✅ All test scenarios pass
✅ No console errors or warnings
✅ Authentication state is properly cleaned up
✅ Old passwords no longer work after change
✅ New passwords work immediately
✅ User experience is smooth and clear
✅ No security vulnerabilities introduced
