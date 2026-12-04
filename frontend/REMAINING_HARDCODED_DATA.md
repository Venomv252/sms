# Remaining Hardcoded Data - Analysis

## ✅ COMPLETED - Critical Updates
- **Layout.jsx** - Sidebar and topbar now use dynamic user/student data from session
- **All school names** - Fully dynamic from backend
- **School emails** - Use dynamic email domains

## 📋 Remaining Sample/Demo Data

The following hardcoded names are in **sample/demo data** that would normally come from API responses. These should be replaced when connecting to real backend APIs:

### Pages with Sample Student Data

1. **ClassAnnouncements.jsx**
   - Sample announcements mentioning "Aarav Sharma"
   - Teacher names (Mr. Rajesh Sen, etc.)
   - **Fix**: When fetching from API, use actual student name: `${selectedStudent.name}`

2. **HomeworkAssignments.jsx**
   - Sample homework descriptions mentioning "Aarav Sharma"
   - **Fix**: API should return personalized homework data

3. **NoticeBoardCirculars.jsx**
   - Sample notices with "Aarav Sharma", "Rajesh & Sunita Sharma"
   - **Fix**: API responses should use actual family data

4. **TeacherRemarks.jsx**
   - Sample remarks mentioning "Aarav"
   - **Fix**: API should return remarks for selected student

5. **FamilyProfile.jsx**
   - Sample family data with "Rajesh Sharma", "Sunita Sharma"
   - **Fix**: This page should load actual family data from `/parent/family` endpoint

## Recommended Approach

### Option 1: Dynamic Sample Data (Quick Fix)
Replace hardcoded names in sample data with dynamic references:

```javascript
// Before
const streamItems = [
  {
    desc: 'Aarav must complete homework',
    // ...
  }
]

// After
export default function MyPage() {
  const { selectedStudent } = useSelectedStudents()
  
  const streamItems = [
    {
      desc: `${selectedStudent?.name || 'Student'} must complete homework`,
      // ...
    }
  ]
}
```

### Option 2: Backend Integration (Proper Fix)
Replace all sample data with API calls:

```javascript
// Before
const streamItems = [/* hardcoded data */]

// After
const [announcements, setAnnouncements] = useState([])

useEffect(() => {
  apiGet(`/parent/student/${selectedStudentIds[0]}/announcements`)
    .then(data => setAnnouncements(data))
}, [selectedStudentIds])
```

## Priority Levels

### HIGH Priority (User-Facing)
- ✅ **Layout.jsx sidebar** - FIXED
- ✅ **Layout.jsx topbar** - FIXED  
- ✅ **All school names** - FIXED

### MEDIUM Priority (Demo Data - Visible but clearly sample)
- FamilyProfile.jsx - Shows guardian/family info
- HomeworkAssignments.jsx - Student name in descriptions
- ClassAnnouncements.jsx - Student mentions in content

### LOW Priority (Demo Data - Less prominent)
- NoticeBoardCirculars.jsx - Sample notices
- TeacherRemarks.jsx - Sample comments
- Sample teacher names (these would come from backend)

## Implementation Guide

### For Demo Data Updates:
```javascript
import { useSelectedStudents } from '../ParentDashboardApp.jsx'

export default function MyPage() {
  const { selectedStudentIds, children } = useSelectedStudents()
  const selectedStudent = children.find(c => c.id === selectedStudentIds[0])
  
  // Use selectedStudent.name instead of hardcoded "Aarav Sharma"
  const content = `${selectedStudent?.name || 'Student'} has completed the assignment`
}
```

### For Backend Integration:
```javascript
const [data, setData] = useState([])

useEffect(() => {
  if (selectedStudentIds.length > 0) {
    apiGet(`/parent/student/${selectedStudentIds[0]}/data`)
      .then(response => setData(response.data))
  }
}, [selectedStudentIds])
```

## Summary

✅ **Critical hardcoded data FIXED:**
- School names (all dynamic)
- User names in UI chrome (sidebar, topbar)
- Email domains

⏳ **Sample data remaining:**
- Demo content in pages (announcements, homework descriptions, etc.)
- These are **placeholders** until backend APIs are connected
- Not critical for multi-school support
- Should be replaced when implementing real data fetching

## Next Steps

1. **For Multi-School Support**: ✅ COMPLETE - System is ready
2. **For Production**: Replace sample data with API calls to backend
3. **For Demo**: Current sample data is acceptable as placeholder content

The system is now **fully multi-school compatible** at the infrastructure level. The remaining hardcoded names are just sample content that would be replaced by real API data in production.
