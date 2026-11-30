# Integration Test Plan - Driver Dashboard Features

**Project:** School ERP - Driver Dashboard Fix & Upgrade  
**Date:** November 30, 2026  
**Version:** 1.0  
**Tester:** _______________  
**Environment:** Development/Testing

---

## Prerequisites

### 1. Environment Setup
- [ ] PostgreSQL database is running
- [ ] Backend server is running (`cd backend && npm run dev`)
- [ ] Frontend server is running (`cd frontend && npm run dev`)
- [ ] Database schema is updated (`npx prisma db push` or `migrate dev`)
- [ ] Seed data is loaded (`node seed-driver-features.js`)

### 2. Browser Setup
- [ ] Modern browser (Chrome, Firefox, Edge, Safari)
- [ ] JavaScript enabled
- [ ] Location services available (for GPS features)
- [ ] Console open for debugging (F12)

### 3. Test Data Verification
Confirm these accounts exist (from seed):
- [ ] Driver 1: `suresh.patel@greenwood-test.edu` / `TempPass@123` (Must change password)
- [ ] Driver 2: `ramesh.kumar@greenwood-test.edu` / `Driver@123`
- [ ] Parent 1: `rajesh.sharma@example.com` / `Parent@123` (2 children)
- [ ] Parent 2: `priya.reddy@example.com` / `Parent@123` (1 child)

---

## Test Cases

## Test Case 1: Mandatory Password Change Flow ⚠️ CRITICAL

**Priority:** HIGH  
**Feature:** Password Management  
**User:** Driver 1 (Suresh Patel)

### Steps:
1. Navigate to login page
2. Enter credentials:
   - Email: `suresh.patel@greenwood-test.edu`
   - Password: `TempPass@123`
3. Click "Login"

### Expected Results:
- [ ] Login succeeds with authentication
- [ ] User is immediately redirected to `/change-password` page
- [ ] Cannot access any dashboard pages until password is changed
- [ ] Password change form displays with:
  - [ ] Current password field
  - [ ] New password field with strength indicator
  - [ ] Confirm password field
  - [ ] Eye icons to show/hide passwords
  - [ ] Real-time validation messages

### Password Validation Tests:
Test these passwords and verify they are **rejected**:
- [ ] `short` - Too short (< 8 characters)
- [ ] `alllowercase123` - No uppercase letter
- [ ] `ALLUPPERCASE123` - No lowercase letter
- [ ] `NoNumbersHere` - No number
- [ ] `password` - Too weak

Test these passwords and verify they are **accepted**:
- [ ] `NewDriver@123` - Meets all requirements
- [ ] `SecurePass1` - Meets all requirements

### After Password Change:
4. Enter current password: `TempPass@123`
5. Enter new password: `NewDriver@123`
6. Confirm password: `NewDriver@123`
7. Click "Change Password"

### Expected Results:
- [ ] Success message displays
- [ ] User is logged out automatically
- [ ] Redirected to login page
- [ ] Can login with NEW password (`NewDriver@123`)
- [ ] No longer redirected to change password page
- [ ] `mustChangePassword` flag is now `false` in database
- [ ] `lastPasswordChange` is set to current timestamp
- [ ] Old sessions are invalidated (tokenVersion incremented)

### Edge Cases:
- [ ] Cannot use same password as current password
- [ ] Form validates in real-time (before submission)
- [ ] Error messages are clear and helpful
- [ ] Password strength indicator updates dynamically

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Case 2: Normal Password Change (Settings)

**Priority:** MEDIUM  
**Feature:** Password Management  
**User:** Driver 2 (Ramesh Kumar)

### Steps:
1. Login as Driver 2: `ramesh.kumar@greenwood-test.edu` / `Driver@123`
2. Navigate to Driver Dashboard (should load normally)
3. Click "Settings" icon in top-right header
4. Navigate to Settings page
5. Verify "Password" tab is active by default
6. Enter current password: `Driver@123`
7. Enter new password: `UpdatedDriver@456`
8. Confirm password: `UpdatedDriver@456`
9. Click "Change Password"

### Expected Results:
- [ ] Settings page loads with 3 tabs (Password, Profile, Notifications)
- [ ] Password tab is active
- [ ] Form has same validation as mandatory change
- [ ] Success message displays
- [ ] Can login with new password
- [ ] `lastPasswordChange` is updated

### Profile Tab Test:
10. Click "Profile" tab

### Expected Results:
- [ ] Shows driver information (name, email, phone, license)
- [ ] Information is read-only or editable based on design

### Notifications Tab Test:
11. Click "Notifications" tab

### Expected Results:
- [ ] Shows notification preferences
- [ ] Can toggle notification settings

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Case 3: Parent Multi-Child Selection & Transport Info

**Priority:** HIGH  
**Feature:** Parent Student Selection  
**User:** Parent 1 (Rajesh Sharma - 2 children)

### Steps:
1. Login as Parent 1: `rajesh.sharma@example.com` / `Parent@123`
2. Navigate to "Bus & Commute Tracker" (or CommuteBus page)
3. Observe Student Selector component

### Expected Results:
- [ ] Student Selector displays with header "Your Children"
- [ ] Shows "2 of 2 selected" badge initially
- [ ] Two student cards visible:
  - [ ] Aarav Sharma (Grade 10-B, Roll: GWS-10-B-024)
  - [ ] Ananya Sharma (Grade 8-A, Roll: GWS-08-A-015)
- [ ] Both students have "✓ Transport" badge
- [ ] Both students auto-selected (checkboxes checked)
- [ ] Shows transport preview: "HSR Layout - Greenwood" route

### Transport Information Display:
Verify Transport Info section shows TWO cards:

#### Card 1: Aarav Sharma
- [ ] Header shows student name and "Live Trip" or "Inactive" status
- [ ] **Bus Details Section:**
  - [ ] Bus Number: BUS-14
  - [ ] Registration: KA-01-MN-5678
  - [ ] Capacity: 45 seats
  - [ ] Status: Active (green)
- [ ] **Driver Details Section:**
  - [ ] Driver avatar with initials "SP"
  - [ ] Driver Name: Suresh Patel
  - [ ] License Number: DL-KA-01-20200012345
  - [ ] Phone number with clickable tel: link
- [ ] **Route Information Section:**
  - [ ] Route Name: HSR Layout - Greenwood
  - [ ] Start Location: HSR Layout Bus Stop
  - [ ] End Location: Greenwood International School
- [ ] **Pickup Point Section:**
  - [ ] Name: Oakwood Enclave Gate 1
  - [ ] Address displayed
  - [ ] Pickup Time: 07:30 AM
  - [ ] Drop Time: 04:00 PM
- [ ] **Active Trip Section (if trip is active):**
  - [ ] Trip Type: Morning Pickup / Afternoon Drop
  - [ ] Status: In Progress
  - [ ] Current GPS coordinates
  - [ ] Live tracking indicator

#### Card 2: Ananya Sharma
- [ ] Same structure as Card 1
- [ ] Shows same bus and route (siblings travel together)
- [ ] All information matches Aarav's except student name

### Selection Tests:
4. Click on Aarav's card to deselect

### Expected Results:
- [ ] Aarav's card becomes unselected (gray border)
- [ ] Only Ananya's transport info displays
- [ ] Badge updates to "1 of 2 selected"
- [ ] Info note shows "You can select multiple children..."

5. Try to deselect Ananya (the only selected child)

### Expected Results:
- [ ] Cannot deselect (at least one must remain selected)
- [ ] Card remains selected

6. Reselect Aarav

### Expected Results:
- [ ] Both cards selected again
- [ ] Both transport info cards display
- [ ] Badge shows "2 of 2 selected"

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Case 4: Parent Single-Child View

**Priority:** MEDIUM  
**Feature:** Parent Student Selection  
**User:** Parent 2 (Priya Reddy - 1 child)

### Steps:
1. Login as Parent 2: `priya.reddy@example.com` / `Parent@123`
2. Navigate to "Bus & Commute Tracker"

### Expected Results:
- [ ] Student Selector shows ONE child card:
  - [ ] Arjun Reddy (Grade 9-C, Roll: GWS-09-C-032)
- [ ] Badge shows "1 of 1 selected"
- [ ] Child is auto-selected
- [ ] Shows "✓ Transport" badge
- [ ] Transport preview: "Koramangala - Greenwood"

### Transport Information:
- [ ] Shows ONE transport card for Arjun
- [ ] **Bus:** BUS-22 (KA-01-MN-7890)
- [ ] **Driver:** Ramesh Kumar
- [ ] **Route:** Koramangala - Greenwood
- [ ] **Pickup Point:** Koramangala 5th Block Bus Stop
- [ ] **Times:** 07:20 AM / 04:10 PM

### Edge Case:
3. Try to deselect the only child

### Expected Results:
- [ ] Cannot deselect (button doesn't work or stays selected)
- [ ] At least one child must remain selected

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Case 5: Driver Emergency Contacts - CRUD Operations

**Priority:** HIGH  
**Feature:** Emergency Assistance  
**User:** Driver 1 (Suresh Patel)

### Setup:
1. Login as Driver 1 (use NEW password if changed in Test 1)
2. Navigate to "Emergency Assistance" from sidebar
3. Verify "Personal Emergency Contacts" tab is active

### View Existing Contacts:
Verify 2 pre-seeded contacts display:
- [ ] Contact 1: Sunita Patel (Spouse)
  - [ ] Phone: +91 98765 22224
  - [ ] Alternate: +91 80 2345 6789
  - [ ] Added date shown
  - [ ] Edit button visible
  - [ ] Delete button visible
  - [ ] Phone links are clickable (tel: protocol)
- [ ] Contact 2: Rajesh Patel (Brother)
  - [ ] Phone: +91 98765 22225
  - [ ] No alternate phone shown

### Add New Contact:
4. Click "Add Contact" button

### Expected Results:
- [ ] Modal opens with form
- [ ] Title: "Add Emergency Contact"
- [ ] Form fields visible:
  - [ ] Full Name (required)
  - [ ] Relationship (required)
  - [ ] Phone Number (required)
  - [ ] Alternate Phone (optional)
- [ ] "Cancel" and "Add Contact" buttons

5. Fill form:
   - Name: `Dr. Kumar Medical Center`
   - Relationship: `Family Doctor`
   - Phone: `+91 80 1234 5678`
   - Alternate: (leave empty)
6. Click "Add Contact"

### Expected Results:
- [ ] Modal closes
- [ ] New contact appears in list
- [ ] Success message or notification
- [ ] Total contacts: 3
- [ ] Info note shows "You can add 2 more contacts"

### Edit Contact:
7. Click "Edit" button on "Sunita Patel" contact
8. Modal opens with pre-filled data
9. Change relationship from "Spouse" to "Wife"
10. Click "Update Contact"

### Expected Results:
- [ ] Modal closes
- [ ] Contact updates with new relationship
- [ ] All other data remains unchanged

### Delete Contact:
11. Click "Delete" button on "Rajesh Patel" contact

### Expected Results:
- [ ] Confirmation dialog appears
- [ ] "Are you sure you want to delete this emergency contact?"
- [ ] Cancel and Confirm options

12. Click "Confirm" (or "Delete")

### Expected Results:
- [ ] Contact removed from list
- [ ] Total contacts: 2
- [ ] Info note shows "You can add 3 more contacts"

### 5-Contact Limit Test:
13. Add 3 more contacts to reach limit (total 5)

### Expected Results:
- [ ] After 5th contact, "Add Contact" button becomes disabled
- [ ] Info note disappears or shows "Maximum 5 contacts reached"
- [ ] Cannot add 6th contact

14. Delete one contact

### Expected Results:
- [ ] "Add Contact" button becomes enabled again
- [ ] Info note shows "You can add 1 more contact"

### Validation Tests:
15. Click "Add Contact" and try to submit empty form

### Expected Results:
- [ ] Form validation prevents submission
- [ ] "Name is required" error
- [ ] "Relationship is required" error
- [ ] "Phone number is required" error

16. Try invalid phone format (e.g., "123")

### Expected Results:
- [ ] Validation error (if implemented)
- [ ] Or backend rejects with error message

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Case 6: Nearby Buses Feature

**Priority:** HIGH  
**Feature:** Emergency Assistance - Nearby Buses  
**User:** Driver 2 (Ramesh Kumar)

### Setup:
1. Login as Driver 2
2. Navigate to "Emergency Assistance"
3. Click "Nearby School Buses" tab

### Initial State:
### Expected Results:
- [ ] Empty state displays
- [ ] Icon: MapPin (location icon)
- [ ] Message: "Location Not Detected"
- [ ] Instructions to click button
- [ ] "Find Nearby Buses" button visible

### Location Permission Request:
4. Click "Find Nearby Buses" button

### Expected Results:
- [ ] Browser prompts for location permission
- [ ] Button shows "Loading..." with spinner
- [ ] Button is disabled during load

### After Granting Permission:
(Assuming you're testing from Bangalore or simulating location)

### Expected Results:
- [ ] Loading completes
- [ ] Info banner shows: "Found X bus(es) near your location"
- [ ] Bus cards display for nearby buses
- [ ] Should see at least 1 bus: BUS-14 (Suresh's bus, 7km away if testing from Koramangala)

### Bus Card Verification:
For each bus card, verify:
- [ ] **Bus Number:** BUS-14
- [ ] **Distance Badge:** ~7.00 km (or actual calculated distance)
- [ ] **Registration:** KA-01-MN-5678
- [ ] **Route:** HSR Layout - Greenwood
- [ ] **Driver:** Suresh Patel
- [ ] **Call Driver Button:** Clickable with phone icon
- [ ] **GPS Update Time:** "GPS updated X min ago"
- [ ] GPS timestamp is recent (<5 minutes)

### Call Driver Test:
5. Click "Call Driver" button

### Expected Results:
- [ ] Opens phone dialer (tel: link)
- [ ] Phone number is correct: +91 98765 22222

### No Buses Scenario:
(This tests filters working correctly)

### Expected Results:
- [ ] If no buses within 10km, shows empty state
- [ ] Message: "No Nearby Buses Found"
- [ ] Explanation about 10km radius and GPS freshness

### Location Denied:
6. Deny location permission (or test with denied state)

### Expected Results:
- [ ] Error banner displays
- [ ] Message about location permission denied
- [ ] "Try Again" button appears
- [ ] Can retry permission request

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Case 7: Nearest Police Stations Finder

**Priority:** HIGH  
**Feature:** Emergency Assistance - Police Stations  
**User:** Driver 1 (Suresh Patel)

### Setup:
1. Login as Driver 1
2. Navigate to "Emergency Assistance"
3. Click "Nearest Police Stations" tab

### Initial State:
### Expected Results:
- [ ] Empty state displays
- [ ] Icon: Shield (police shield icon)
- [ ] Message: "Location Not Detected"
- [ ] "Find Police Stations" button visible

### Location Request:
4. Click "Find Police Stations" button
5. Grant location permission

### Expected Results:
- [ ] Loading spinner displays
- [ ] Button disabled during load
- [ ] API call to `/driver/nearest-police-stations?lat=X&lng=Y`

### After Loading:
(Results depend on actual location, Nominatim data, and cache)

### Expected Results:
- [ ] Info banner: "Found X police station(s) near your location (within 10km)"
- [ ] Police station cards display (if any found)
- [ ] Maximum 5 stations shown
- [ ] Sorted by distance (closest first)

### Police Station Card Verification:
For each station, verify:
- [ ] **Shield Icon:** Red shield in top-left
- [ ] **Station Name:** e.g., "HSR Layout Police Station"
- [ ] **Distance:** e.g., "2.34 km away" (red text)
- [ ] **Address:** Full address with MapPin icon
- [ ] **Phone Number:** Clickable call button (if available)
- [ ] **GPS Coordinates:** Latitude and longitude shown
- [ ] **Directions Button:** Link to Google Maps

### Directions Test:
6. Click "Directions" button on any station

### Expected Results:
- [ ] Opens Google Maps in new tab
- [ ] Destination is set to station coordinates
- [ ] Shows "Get Directions" in Google Maps

### Call Station Test:
7. If phone number available, click "Call" button

### Expected Results:
- [ ] Opens phone dialer
- [ ] Phone number is populated

### No Stations Scenario:
### Expected Results:
- [ ] If no stations within 10km, shows empty state
- [ ] Message: "No Police Stations Found"
- [ ] Note: "Data sourced from OpenStreetMap"

### Cache Test:
8. Close and reopen "Nearest Police Stations" tab
9. Click "Find Police Stations" again (same location)

### Expected Results:
- [ ] Results load faster (from cache)
- [ ] Same stations appear
- [ ] Cache valid for 24 hours

### Error Handling:
10. Test with no internet connection (or block Nominatim API)

### Expected Results:
- [ ] Error banner displays
- [ ] Clear error message
- [ ] Can retry

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Case 8: Driver Dashboard Integration

**Priority:** MEDIUM  
**Feature:** Driver Dashboard  
**User:** Driver 2 (Ramesh Kumar)

### Navigation Test:
1. Login as Driver 2
2. Verify sidebar navigation includes:
   - [ ] Driver Cockpit (dashboard icon)
   - [ ] My Routes
   - [ ] Create Route
   - [ ] Route & Waypoints
   - [ ] Student Roster
   - [ ] Fleet Proximity
   - [ ] Breakdown
   - [ ] Fuel & Expenses
   - [ ] Incidents
   - [ ] **Emergency Assistance** (new)
   - [ ] School Hotlines

### Header Test:
- [ ] "DRIVER PORTAL" label visible
- [ ] Page title updates based on current page
- [ ] Notifications bell icon
- [ ] Settings gear icon (clickable)
- [ ] User avatar with initials "RK"
- [ ] User name: "Ramesh Kumar"
- [ ] Employee ID or "Driver" label

### Driver Cockpit Page:
3. Click "Driver Cockpit"

### Expected Results:
- [ ] Dashboard loads without mock data fallback
- [ ] Shows real data from API
- [ ] No console errors
- [ ] No "mock data" warnings
- [ ] Stats and information from actual database

### Mobile Menu Test:
4. Resize browser to mobile width (<768px)

### Expected Results:
- [ ] Sidebar auto-closes
- [ ] Hamburger menu appears
- [ ] Can open sidebar by clicking hamburger
- [ ] Overlay appears behind sidebar
- [ ] Can close by clicking overlay

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Case 9: Responsive Design & Browser Compatibility

**Priority:** MEDIUM  
**Feature:** UI/UX  
**Users:** All roles

### Desktop Test (1920x1080):
- [ ] Parent dashboard displays correctly
- [ ] Driver dashboard displays correctly
- [ ] Student selector grid has 2-3 columns
- [ ] Transport info cards side-by-side
- [ ] Emergency contacts grid proper spacing
- [ ] No horizontal scrolling
- [ ] All text readable

### Tablet Test (768x1024):
- [ ] Layouts adjust appropriately
- [ ] Grids collapse to 2 columns or single column
- [ ] Navigation remains usable
- [ ] Forms are accessible
- [ ] Buttons are touchable (44px min)

### Mobile Test (375x667):
- [ ] Single column layouts
- [ ] Hamburger menu works
- [ ] Forms are usable
- [ ] No horizontal scrolling
- [ ] Touch targets adequate
- [ ] Text is readable (min 14px)

### Browser Tests:
Test on multiple browsers:
- [ ] **Chrome:** All features work
- [ ] **Firefox:** All features work
- [ ] **Safari:** All features work
- [ ] **Edge:** All features work

### Accessibility:
- [ ] Keyboard navigation works
- [ ] Tab order is logical
- [ ] Focus indicators visible
- [ ] Screen reader compatible (basic test)
- [ ] Color contrast sufficient (4.5:1 minimum)

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Case 10: Security & Error Handling

**Priority:** HIGH  
**Feature:** Security  
**Users:** All roles

### Authentication Tests:
1. Try accessing protected routes without login

### Expected Results:
- [ ] Redirected to login page
- [ ] Cannot access `/driver/dashboard` when logged out
- [ ] Cannot access `/parent/dashboard` when logged out

2. Login as Parent, try to access Driver routes

### Expected Results:
- [ ] Access denied or redirected
- [ ] Role-based access control works

### Session Management:
3. Login as Driver 1
4. Change password
5. Try to use old session in another tab

### Expected Results:
- [ ] Old session invalidated
- [ ] Forced to login again
- [ ] tokenVersion increment works

### API Error Handling:
6. Disconnect backend (stop server)
7. Try to load parent transport info

### Expected Results:
- [ ] Loading state appears
- [ ] Error message displays after timeout
- [ ] "Failed to load" or similar message
- [ ] No app crash
- [ ] Can retry when backend is back

### Invalid Data:
8. Try to add emergency contact with invalid phone

### Expected Results:
- [ ] Validation error
- [ ] Clear error message
- [ ] Form doesn't submit

### SQL Injection Protection:
9. Try entering SQL in form fields (e.g., `'; DROP TABLE users;--`)

### Expected Results:
- [ ] Input sanitized
- [ ] No database errors
- [ ] No SQL injection possible

### XSS Protection:
10. Try entering script tags in name field (e.g., `<script>alert('XSS')</script>`)

### Expected Results:
- [ ] Script not executed
- [ ] Input escaped properly
- [ ] No XSS vulnerability

**Status:** ☐ Pass ☐ Fail ☐ Blocked  
**Notes:** _______________________________________________

---

## Test Execution Summary

### Statistics:
- **Total Test Cases:** 10
- **Passed:** _____
- **Failed:** _____
- **Blocked:** _____
- **Pass Rate:** _____%

### Critical Issues Found:
1. _______________________________________________
2. _______________________________________________
3. _______________________________________________

### Non-Critical Issues:
1. _______________________________________________
2. _______________________________________________
3. _______________________________________________

### Browser-Specific Issues:
1. _______________________________________________
2. _______________________________________________

### Performance Notes:
- Page load times: _______________
- API response times: _______________
- Location services speed: _______________

---

## Sign-Off

### Tester Information:
- **Name:** _______________________________________________
- **Date:** _______________________________________________
- **Environment:** Development / Staging / Production
- **Build Version:** _______________________________________________

### Approval:
- [ ] All critical test cases passed
- [ ] No blocking issues found
- [ ] Ready for production deployment

**Tester Signature:** _______________________________________________  
**Date:** _______________________________________________

---

## Notes for Running Tests

### Setup Commands:
```bash
# Terminal 1 - Backend
cd backend
npx prisma db push
node seed-driver-features.js
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### Quick Test Checklist:
1. ✅ Mandatory password change (Driver 1)
2. ✅ Settings password change (Driver 2)
3. ✅ Parent 2-child selection (Parent 1)
4. ✅ Parent 1-child view (Parent 2)
5. ✅ Emergency contacts CRUD (Driver 1)
6. ✅ Nearby buses with GPS (Driver 2)
7. ✅ Police stations finder (Driver 1)
8. ✅ Dashboard navigation (Any driver)
9. ✅ Responsive design (All roles)
10. ✅ Security & errors (All users)

### Tips:
- Keep browser console open (F12) to catch errors
- Use Chrome DevTools for mobile testing
- Test location features with real GPS or browser simulation
- Clear cache between tests if needed
- Check Network tab for API calls and responses

---

**Document Version:** 1.0  
**Last Updated:** November 30, 2026  
**Prepared By:** AI Development Assistant
