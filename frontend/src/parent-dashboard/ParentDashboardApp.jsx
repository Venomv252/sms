import React, { createContext, useState, useContext, useEffect } from 'react'
import './index.css'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import AttendanceTracker from './pages/AttendanceTracker.jsx'
import Performance from './pages/Performance.jsx'
import HomeworkAssignments from './pages/HomeworkAssignments.jsx'
import ExamDatesheet from './pages/ExamDatesheet.jsx'
import ResultsReportCards from './pages/ResultsReportCards.jsx'
import PTMScheduler from './pages/PTMScheduler.jsx'
import TeacherRemarks from './pages/TeacherRemarks.jsx'
import QueryHelpdesk from './pages/QueryHelpdesk.jsx'
import ParentMgmtComms from './pages/ParentMgmtComms.jsx'
import NoticeBoardCirculars from './pages/NoticeBoardCirculars.jsx'
import ClassAnnouncements from './pages/ClassAnnouncements.jsx'
import SchoolTimings from './pages/SchoolTimings.jsx'
import ChildDailyPulse from './pages/ChildDailyPulse.jsx'
import SyllabusProgress from './pages/SyllabusProgress.jsx'
import FeePayment from './pages/FeePayment.jsx'
import CommuteBus from './pages/CommuteBus.jsx'
import FamilyProfile from './pages/FamilyProfile.jsx'
import TimetableCalendar from './pages/TimetableCalendar.jsx'
import { apiGet } from '../api.js'
import { SchoolProvider } from '../context/SchoolContext.jsx'

// Create context for selected students
const SelectedStudentsContext = createContext({
  selectedStudentIds: [],
  setSelectedStudentIds: () => {},
  children: [],
  loading: true,
  refreshChildren: () => {}
})

export const useSelectedStudents = () => useContext(SelectedStudentsContext)

export default function App() {
  const [selectedStudentIds, setSelectedStudentIds] = useState([])
  const [children, setChildren] = useState([])
  const [loading, setLoading] = useState(true)

  const loadChildren = async () => {
    setLoading(true)
    try {
      const response = await apiGet('/parent/children')
      const childrenData = response.data?.children || response.children || []
      
      setChildren(childrenData)
      
      // Auto-select first child by default if none selected
      if (childrenData.length > 0 && selectedStudentIds.length === 0) {
        setSelectedStudentIds([childrenData[0].id])
      }
    } catch (err) {
      console.error('Error loading children:', err)
      setChildren([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadChildren()
  }, [])

  const contextValue = {
    selectedStudentIds,
    setSelectedStudentIds,
    children,
    loading,
    refreshChildren: loadChildren
  }

  return (
    <SchoolProvider>
      <SelectedStudentsContext.Provider value={contextValue}>
        <div className="parent-dashboard-root">
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="child-daily-pulse" element={<ChildDailyPulse />} />
              <Route path="school-timings" element={<SchoolTimings />} />
              <Route path="attendance" element={<AttendanceTracker />} />
              <Route path="performance" element={<Performance />} />
              <Route path="homework" element={<HomeworkAssignments />} />
              <Route path="syllabus" element={<SyllabusProgress />} />
              <Route path="timetable" element={<TimetableCalendar />} />
              <Route path="exam-datesheet" element={<ExamDatesheet />} />
              <Route path="results" element={<ResultsReportCards />} />
              <Route path="ptm-scheduler" element={<PTMScheduler />} />
              <Route path="teacher-remarks" element={<TeacherRemarks />} />
              <Route path="query-helpdesk" element={<QueryHelpdesk />} />
              <Route path="parent-management" element={<ParentMgmtComms />} />
              <Route path="notice-board" element={<NoticeBoardCirculars />} />
              <Route path="class-announcements" element={<ClassAnnouncements />} />
              <Route path="fee-payment" element={<FeePayment />} />
              <Route path="commute-bus" element={<CommuteBus />} />
              <Route path="family-profile" element={<FamilyProfile />} />
            </Route>
          </Routes>
        </div>
      </SelectedStudentsContext.Provider>
    </SchoolProvider>
  )
}
