# Parent Dashboard - Multi-Child Support

## Overview
The Parent Dashboard now supports multiple children per parent account. Parents can select which child(ren) they want to view information for, and all dashboard pages will display data for the selected child(ren).

## Key Features

### 1. Student Selection Context
- **Global Context**: `SelectedStudentsContext` in `ParentDashboardApp.jsx` manages selected students across all pages
- **Auto-loading**: Children are automatically loaded when the app starts
- **Auto-selection**: First child is automatically selected by default
- **Persistent Selection**: Selected children persist as you navigate between pages

### 2. Student Selector Component
**Location**: `components/StudentSelector.jsx`

**Features**:
- Visual card-based interface for each child
- Multi-select support (can select multiple children)
- Shows child details: name, class, roll number
- Transport status indicator
- Cannot deselect all children (at least one must remain selected)
- Loading and error states
- Empty state when no children found

### 3. Updated Pages

#### Dashboard (`pages/Dashboard.jsx`)
- **Integrated**: ✅
- **Features**:
  - Student selector at the top
  - Dynamic greeting with selected child's name
  - Loads dashboard data via API for selected student
  - Shows empty state if no child selected
  - Error handling with retry option
  - Quick stats, live updates, and comprehensive overview

#### Attendance Tracker (`pages/AttendanceTracker.jsx`)
- **Integrated**: ✅
- **Features**:
  - Student selector integration
  - Shows selected child's name in header
  - Ready for API integration to load attendance data
  - Empty state if no child selected

#### Commute & Bus Tracker (`pages/CommuteBus.jsx`)
- **Integrated**: ✅
- **Features**:
  - Clean implementation with StudentSelector
  - Uses TransportInfo component for displaying transport details
  - Shows empty state if no child selected
  - Fully connected to context

### 4. Transport Info Component
**Location**: `components/TransportInfo.jsx`

**Features**:
- Displays transport information for selected students
- Loads transport data from API
- Shows route details, driver info, and live tracking (when available)
- Handles students without transport
- Loading and error states

## API Integration

### Expected API Endpoints

#### Get Parent's Children
```
GET /parent/children
Response: {
  children: [
    {
      id: number,
      name: string,
      grade: string,
      section: string,
      rollNumber: string,
      hasTransport: boolean,
      transportAssignment: {
        route: {
          routeName: string,
          ...
        },
        ...
      }
    }
  ]
}
```

#### Get Student Dashboard
```
GET /parent/student/:studentId/dashboard
Response: {
  // Dashboard summary data
  attendance: {...},
  performance: {...},
  fees: {...},
  homework: {...}
}
```

#### Get Student Attendance
```
GET /parent/student/:studentId/attendance
Response: {
  // Attendance records
  overall: {...},
  monthly: {...},
  leaves: [...]
}
```

#### Get Student Transport Info
```
GET /parent/student/:studentId/transport
Response: {
  // Transport details
  route: {...},
  driver: {...},
  schedule: {...}
}
```

## Usage in Other Pages

To integrate the student selector in other pages:

```jsx
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import StudentSelector from '../components/StudentSelector.jsx'

export default function YourPage() {
  const { selectedStudentIds, children, loading } = useSelectedStudents()
  
  // Get the first selected child
  const selectedChild = children.find(child => child.id === selectedStudentIds[0])
  
  return (
    <div>
      <StudentSelector />
      
      {selectedStudentIds.length === 0 ? (
        <div>Please select a child</div>
      ) : (
        <div>
          {/* Your page content using selectedChild or selectedStudentIds */}
        </div>
      )}
    </div>
  )
}
```

## Remaining Pages to Update

The following pages still need integration with the student selector:

1. ✅ Dashboard - **DONE**
2. ✅ AttendanceTracker - **DONE**
3. ✅ CommuteBus - **DONE**
4. ⏳ Performance
5. ⏳ HomeworkAssignments
6. ⏳ ExamDatesheet
7. ⏳ ResultsReportCards
8. ⏳ PTMScheduler
9. ⏳ TeacherRemarks
10. ⏳ QueryHelpdesk
11. ⏳ ParentMgmtComms
12. ⏳ NoticeBoardCirculars
13. ⏳ ClassAnnouncements
14. ⏳ SchoolTimings
15. ⏳ ChildDailyPulse
16. ⏳ SyllabusProgress
17. ⏳ FeePayment
18. ⏳ FamilyProfile
19. ⏳ TimetableCalendar

## Backend Requirements

To fully support this feature, the backend needs to:

1. **Implement `/parent/children` endpoint**
   - Returns all children linked to the authenticated parent
   - Includes basic student info and transport assignment

2. **Update existing endpoints to accept studentId**
   - Most endpoints should be updated to: `/parent/student/:studentId/<resource>`
   - This ensures parents can only access their own children's data

3. **Authorization middleware**
   - Verify that the authenticated parent has access to the requested student
   - Return 403 Forbidden if parent tries to access another parent's child

4. **Sample Backend Route Structure**:
```javascript
// Get parent's children
router.get('/parent/children', authenticateParent, async (req, res) => {
  // Return children linked to req.user.id
})

// Get student-specific data (with authorization)
router.get('/parent/student/:studentId/dashboard', 
  authenticateParent, 
  verifyParentStudentRelationship,
  async (req, res) => {
    // Return dashboard data for req.params.studentId
  }
)
```

## Testing Checklist

- [ ] Parent with one child sees child auto-selected
- [ ] Parent with multiple children can select any child
- [ ] Parent with multiple children can select multiple children
- [ ] Cannot deselect all children (at least one must be selected)
- [ ] Selected child persists across page navigation
- [ ] Dashboard loads correct data for selected child
- [ ] Attendance page shows correct student name
- [ ] Transport page shows correct transport info
- [ ] Error handling works (API failures)
- [ ] Loading states display correctly
- [ ] Empty states display when appropriate

## Future Enhancements

1. **Comparison View**: Allow viewing multiple children side-by-side
2. **Quick Switch**: Add a dropdown in the header to quickly switch between children
3. **Notifications**: Show notifications count per child
4. **Filtering**: Filter data by selected children
5. **Export**: Export reports for selected children
6. **Preferences**: Remember last selected child per session
