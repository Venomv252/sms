# Class Management & Teacher Assignment - Testing Guide

## Overview
This feature allows **Accountants** to create and manage subjects and classes, assign teachers to classes, and enables **Teachers** to mark attendance for their assigned classes.

---

## Prerequisites

### 1. Start the Backend Server
```bash
cd sms/backend
npm install
npm run dev
```
The API should be running on `http://localhost:5000`

### 2. Start the Frontend Development Server
```bash
cd sms/frontend
npm install
npm run dev
```
The frontend should be accessible at `http://localhost:5173` (or the port shown in terminal)

### 3. Required Test Accounts

You'll need:
- **1 Accountant account** (to create subjects and classes)
- **1 Teacher account** (to mark attendance)
- **At least 3-5 Student accounts** (to mark attendance for)

**Note:** All accounts must belong to the same school for testing.

---

## Complete Testing Flow

### STEP 1: Login as Accountant

1. Navigate to the login page
2. Enter accountant credentials
3. Verify you're redirected to the Accountant Dashboard

### STEP 2: Create a Subject

1. In the Accountant Dashboard, click **"Subject Management"** from the left sidebar
2. Click **"Create New Subject"** button
3. Fill in the form:
   - **Subject Name**: `Mathematics`
   - **Subject Code**: `MATH101`
   - **Description**: `Basic Mathematics for Grade 10`
   - **Credits**: `4`
   - **Assigned Teacher**: Select a teacher from the dropdown
4. Click **"Create Subject"**
5. Verify:
   - ✅ Success message appears
   - ✅ Subject appears in the subjects table
   - ✅ Subject shows correct teacher assignment
   - ✅ Stats cards update (Total Subjects count increases)

**Repeat this step to create more subjects** (e.g., Physics, English, etc.)

### STEP 3: Create a Class

1. Click **"Class Management"** from the left sidebar
2. Click **"Create New Class"** button
3. Fill in the form:
   - **Class Name**: `Mathematics - Grade 10A`
   - **Grade**: `10`
   - **Section**: `A`
   - **Subject**: Select `Mathematics (MATH101)` from dropdown
   - **Teacher**: Select the teacher assigned to Mathematics
   - **Academic Year**: `2024-2025`
4. Click **"Create Class"**
5. Verify:
   - ✅ Success message appears
   - ✅ Class appears in the classes table
   - ✅ Class shows correct teacher and subject
   - ✅ Grade/Section badge displays correctly
   - ✅ Stats cards update (Total Classes count increases)

**Repeat this step to create more classes** for different subjects, grades, or sections.

### STEP 4: Verify Class Details

In the Class Management page:
1. Find your created class in the table
2. Verify the following columns display correctly:
   - ✅ Class Name
   - ✅ Grade / Section (as a colored badge)
   - ✅ Subject name and code
   - ✅ Teacher name and department
   - ✅ Academic Year
3. Click the **Edit** button (pencil icon)
4. Verify the modal opens with pre-filled data
5. Close the modal without making changes

### STEP 5: Test Filters and Search

In the Class Management page:
1. Use the **Search** box:
   - Type the class name
   - Type the teacher name
   - Type the subject name
   - Verify results filter correctly
2. Use the **Grade** dropdown:
   - Select a grade
   - Verify only classes for that grade are shown
3. Use the **Section** dropdown:
   - Select a section
   - Verify only classes for that section are shown
4. Click **"Clear Filters"**
   - Verify all classes are shown again

### STEP 6: Logout and Login as Teacher

1. Logout from the Accountant account
2. Login with the teacher account that was assigned to a class
3. Verify you're redirected to the Teacher Dashboard

### STEP 7: Navigate to Attendance Page

1. In the Teacher Dashboard, click **"Attendance"** from the sidebar
2. Verify the attendance page loads
3. Check for the following:
   - ✅ Your assigned classes appear in the dropdown
   - ✅ Current date is pre-selected
   - ✅ Stats cards show zeros initially (no attendance marked yet)
   - ✅ Student list loads automatically

### STEP 8: Select Class and Date

1. **Class Selection**:
   - Use the dropdown to select a class
   - Verify the student list updates to show students in that grade/section
2. **Date Selection**:
   - Use the date picker to select today's date
   - Verify you cannot select future dates

### STEP 9: Mark Attendance for Students

1. For each student in the list:
   - Click **"Present"**, **"Late"**, **"Absent"**, **"Medical"**, or **"Excused"**
   - Verify the button becomes highlighted when selected
   - Verify the student's avatar color changes to match the status
2. Use the **"Mark All Present"** button:
   - Click the button
   - Verify all students are marked as "Present"
   - Verify the stats update accordingly
3. Verify the stats cards show:
   - ✅ Total Students count
   - ✅ Present count and percentage
   - ✅ Late count and percentage
   - ✅ Absent count and percentage
   - ✅ Medical count
   - ✅ Attendance Rate percentage

### STEP 10: Save Attendance

1. After marking attendance for students, click **"Save Attendance"**
2. Verify:
   - ✅ Success message: "Attendance saved successfully!"
   - ✅ Button shows loading state while saving
   - ✅ Message disappears after 3 seconds
3. Refresh the page
4. Verify:
   - ✅ Previously marked attendance is still displayed
   - ✅ All student statuses are preserved

### STEP 11: Update Existing Attendance

1. Change the status of a few students
2. Click **"Save Attendance"** again
3. Verify:
   - ✅ Success message appears
   - ✅ Stats update to reflect the changes
4. Refresh the page
5. Verify:
   - ✅ Updated attendance is preserved

### STEP 12: Test Different Classes

1. Switch to a different class using the dropdown
2. Verify:
   - ✅ Student list updates to show students from the new class
   - ✅ Attendance records are specific to the selected class
   - ✅ Stats reset for the new class
3. Mark attendance for this class
4. Save and verify success

### STEP 13: Test Date Changes

1. Change the date to yesterday
2. Verify:
   - ✅ Attendance for yesterday loads (if any was marked)
   - ✅ You can mark/update attendance for past dates
3. Try to select a future date
4. Verify:
   - ✅ Future dates are disabled in the date picker

---

## Expected Behavior Summary

### ✅ Accountant Dashboard
- Can access "Class Management" and "Subject Management" pages
- Can create, edit, and delete subjects
- Can create, edit, and delete classes
- Can assign teachers to subjects and classes
- Cannot delete subjects/classes that have attendance records
- All operations are school-scoped (can only manage their school's data)

### ✅ Teacher Dashboard
- Can view only their assigned classes
- Can mark attendance for students in their classes
- Can update previously marked attendance
- Cannot mark attendance for other teachers' classes
- All attendance is linked to specific class and date

### ✅ Data Validation
- Subject codes must be unique
- Cannot create duplicate class (same grade, section, subject, academic year)
- Credits must be between 1 and 10
- Teacher and subject must belong to the same school
- Students must match the class grade and section

---

## Common Issues & Troubleshooting

### Issue 1: "No classes assigned to you"
**Solution**: Make sure the teacher account has been assigned to at least one class by the Accountant.

### Issue 2: "No students found in this class"
**Solution**: Ensure there are student accounts with matching grade and section. Students must have:
- `grade` field matching the class grade
- `section` field matching the class section

### Issue 3: Cannot delete subject/class
**Expected Behavior**: Subjects and classes with existing attendance, homework, or results cannot be deleted to maintain data integrity.

### Issue 4: Teacher cannot see classes
**Solution**: 
1. Verify the teacher account exists in the database
2. Verify classes are assigned to this teacher in the Class Management page
3. Check that all accounts belong to the same school

### Issue 5: Attendance not saving
**Check**:
1. Backend server is running
2. No console errors in browser developer tools
3. Teacher is assigned to the selected class
4. Student belongs to the selected class grade/section

---

## API Endpoints Reference

### Subject Management
- `GET /api/subjects` - List all subjects
- `GET /api/subjects/:id` - Get single subject
- `POST /api/subjects` - Create subject (ACCOUNTANT role)
- `PATCH /api/subjects/:id` - Update subject (ACCOUNTANT role)
- `DELETE /api/subjects/:id` - Delete subject (ACCOUNTANT role)

### Class Management
- `GET /api/classes` - List all classes
- `GET /api/classes/:id` - Get single class
- `POST /api/classes` - Create class (ACCOUNTANT role)
- `PATCH /api/classes/:id` - Update class (ACCOUNTANT role)
- `DELETE /api/classes/:id` - Delete class (ACCOUNTANT role)

### Attendance
- `GET /api/attendance` - Get attendance records
- `POST /api/attendance` - Mark/update attendance (TEACHER role)

### Teachers & Students
- `GET /api/teachers` - List teachers
- `GET /api/teachers/me` - Get current teacher profile
- `GET /api/students` - List students (supports filtering by grade, section)

---

## Success Criteria

The feature is working correctly if:

✅ Accountants can create subjects and assign teachers
✅ Accountants can create classes and link them to subjects and teachers
✅ Teachers can view only their assigned classes
✅ Teachers can mark attendance for students in their classes
✅ Attendance data persists after saving
✅ All operations are school-scoped (users can only access their school's data)
✅ Data validation prevents duplicate or invalid entries
✅ UI displays real-time stats and updates
✅ Search and filtering work correctly
✅ Error messages are clear and helpful

---

## Notes for Developers

### Database Schema
- **Subject** has `teacherId` (many-to-one with Teacher)
- **Class** has `teacherId` and `subjectId` (many-to-one with Teacher and Subject)
- **Attendance** has `studentId`, `classId`, and `date` (unique constraint)
- All models include school isolation through teacher/student relationships

### Security
- All endpoints use `auth` middleware for authentication
- Role-based access control via `allowRoles()` middleware
- School scope enforced at the database query level
- Teachers can only mark attendance for their own classes

### Performance
- Pagination implemented on list endpoints (default 50 items for classes, 100 for subjects)
- Efficient database queries with selective field inclusion
- Stats calculated on-the-fly from filtered data

---

## Next Steps / Future Enhancements

Potential improvements for future development:
1. Bulk attendance marking (mark entire class with one click)
2. Attendance reports and analytics
3. Export attendance to CSV/Excel
4. SMS/Email notifications for absent students
5. Attendance trends and insights
6. Class schedule integration
7. Attendance approval workflow
8. Mobile app for attendance marking

---

**Last Updated**: December 2, 2026
**Feature Version**: 1.0
**Status**: ✅ Ready for Testing
