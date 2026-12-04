# Dynamic School Name Loading

## Overview
The parent dashboard (and all dashboards) now dynamically load school information from the backend instead of using hardcoded school names. This supports the multi-school architecture where different schools can use the same system.

## Changes Made

### Backend Changes

#### 1. Auth Service (`backend/src/services/auth.service.js`)
- Updated `login()` function to include school details in the user object
- Updated `getMe()` function to include school information
- School data includes: `id`, `name`, `code`, `address`

```javascript
// User object now includes:
{
  id, email, username, role, schoolId,
  school: {
    id, name, code, address
  }
}
```

### Frontend Changes

#### 1. School Context (`frontend/src/context/SchoolContext.jsx`)
**New File** - Provides school information across the app

Features:
- Automatically loads school data from authenticated user
- Falls back to `/auth/me` endpoint if needed
- Updates session storage with school info
- Provides global access to school data via `useSchool()` hook

Usage:
```jsx
import { useSchool } from '../context/SchoolContext.jsx'

function MyComponent() {
  const { school, loading, error } = useSchool()
  
  return <div>{school?.name || 'Loading...'}</div>
}
```

#### 2. School Info Hook (`frontend/src/hooks/useSchoolInfo.js`)
**New File** - Convenient hook with helper methods

Features:
- `schoolName` - Full school name with fallback
- `shortSchoolName` - Shortened name (first 2-3 words)
- `schoolCode` - School code
- `schoolAddress` - School address
- `schoolInitials` - Initials for logos (e.g., "SI" for Springfield International)
- `schoolEmailDomain` - Derived email domain

Usage:
```jsx
import { useSchoolInfo } from '../hooks/useSchoolInfo.js'

function MyComponent() {
  const { schoolName, schoolInitials, shortSchoolName } = useSchoolInfo()
  
  return (
    <div>
      <div className="logo">{schoolInitials}</div>
      <h1>{shortSchoolName}</h1>
      <p>Welcome to {schoolName}</p>
    </div>
  )
}
```

#### 3. Parent Dashboard Updates

**ParentDashboardApp.jsx**
- Wrapped with `<SchoolProvider>` to provide school context

**Layout.jsx**
- Uses `useSchool()` to get school information
- Logo initials generated dynamically
- School name displayed dynamically in sidebar

**Dashboard.jsx**
- Uses `useSchool()` to display school name
- School name shown in student hero section

## Multi-School Support

The system now fully supports multiple schools:

1. **Springfield International School** (from seed data)
   - Code: SIS2024
   - Address: 123 Education Avenue, Springfield

2. **Other Schools** can be added via Super Admin dashboard
   - Each school gets its own data
   - School name automatically appears for all users

## How It Works

```
┌─────────────────┐
│   User Login    │
└────────┬────────┘
         │
         ▼
┌─────────────────────┐
│ Backend returns     │
│ user + school data  │
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│ Store in session    │
│ storage             │
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│ SchoolContext loads │
│ school data         │
└────────┬────────────┘
         │
         ▼
┌─────────────────────┐
│ All components can  │
│ access via hooks    │
└─────────────────────┘
```

## Migration from Hardcoded Names

### Before (Hardcoded):
```jsx
<h2>Greenwood High</h2>
<p>Welcome to Greenwood High International School</p>
```

### After (Dynamic):
```jsx
import { useSchoolInfo } from '../hooks/useSchoolInfo.js'

function MyComponent() {
  const { schoolName, shortSchoolName } = useSchoolInfo()
  
  return (
    <>
      <h2>{shortSchoolName}</h2>
      <p>Welcome to {schoolName}</p>
    </>
  )
}
```

## Files Updated

### Parent Dashboard:
- ✅ `ParentDashboardApp.jsx` - Added SchoolProvider
- ✅ `components/Layout.jsx` - Dynamic school name and logo
- ✅ `pages/Dashboard.jsx` - Dynamic school name in hero

### Remaining Parent Dashboard Files to Update:
All other page files can be updated following this pattern:

```jsx
import { useSchoolInfo } from '../../hooks/useSchoolInfo.js'

export default function MyPage() {
  const { schoolName, schoolCode, schoolEmailDomain } = useSchoolInfo()
  
  // Use schoolName, schoolCode, etc. instead of hardcoded values
}
```

## Testing

1. **Single School**: Works automatically with Springfield International School
2. **Multiple Schools**: 
   - Create additional schools via Super Admin dashboard
   - Assign users to different schools
   - Each user will see their own school's name

## Benefits

1. ✅ **Multi-School Support** - System can serve multiple schools
2. ✅ **No Hardcoding** - School names come from database
3. ✅ **Easy Maintenance** - Change school name in one place (database)
4. ✅ **Consistent Data** - All users see correct school information
5. ✅ **Scalable** - Easy to add new schools

## Next Steps

To complete the migration, update remaining files that contain hardcoded school references:

1. Search for "Springfield" or "Greenwood" in codebase
2. Replace with `useSchoolInfo()` hook
3. Update email addresses to use `schoolEmailDomain`
4. Update logos to use `schoolInitials`

## Example Usage in Other Dashboards

The same pattern can be applied to student, teacher, and other dashboards:

```jsx
// In StudentDashboardApp.jsx or any other dashboard
import { SchoolProvider } from '../context/SchoolContext.jsx'

function App() {
  return (
    <SchoolProvider>
      {/* Your app content */}
    </SchoolProvider>
  )
}
```

Then in any component:
```jsx
import { useSchoolInfo } from '../hooks/useSchoolInfo.js'

function MyComponent() {
  const { schoolName } = useSchoolInfo()
  return <h1>Welcome to {schoolName}</h1>
}
```
