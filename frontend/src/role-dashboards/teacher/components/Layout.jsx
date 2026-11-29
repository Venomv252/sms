import React, { useState, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Calendar, ClipboardCheck, BookOpen, Upload,
  FileText, TrendingUp, Award, MessageSquare, User, AlertCircle,
  Megaphone, Mail, FileCheck, Trophy, Bus, Menu, GraduationCap,
  Bell, Settings
} from 'lucide-react'
import RoleSidebar from '../../../components/RoleSidebar.jsx'
import '../../../role-dashboards/admin.css'
import './teacher-theme.css'

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'OVERVIEW', path: '/teacher' },
  { id: 'profile', label: 'Profile', icon: User, group: 'OVERVIEW', path: '/teacher/profile' },
  { id: 'schedule', label: 'Schedule', icon: Calendar, group: 'TEACHING', path: '/teacher/schedule' },
  { id: 'attendance', label: 'Attendance', icon: ClipboardCheck, group: 'TEACHING', path: '/teacher/attendance' },
  { id: 'homework', label: 'Homework', icon: BookOpen, group: 'ACADEMICS', path: '/teacher/homework' },
  { id: 'syllabus', label: 'Syllabus Progress', icon: FileCheck, group: 'ACADEMICS', path: '/teacher/syllabus' },
  { id: 'study-material', label: 'Study Material', icon: Upload, group: 'ACADEMICS', path: '/teacher/study-material' },
  { id: 'results', label: 'Results', icon: FileText, group: 'PERFORMANCE', path: '/teacher/results' },
  { id: 'performance', label: 'Performance', icon: TrendingUp, group: 'PERFORMANCE', path: '/teacher/performance' },
  { id: 'remarks', label: 'Remarks', icon: MessageSquare, group: 'STUDENT MANAGEMENT', path: '/teacher/remarks' },
  { id: 'discipline', label: 'Discipline', icon: AlertCircle, group: 'STUDENT MANAGEMENT', path: '/teacher/discipline' },
  { id: 'sports', label: 'Sports', icon: Trophy, group: 'EXTRACURRICULAR', path: '/teacher/sports' },
  { id: 'announcements', label: 'Announcements', icon: Megaphone, group: 'COMMUNICATION', path: '/teacher/announcements' },
  { id: 'parent-complaints', label: 'Parent Complaints', icon: Mail, group: 'COMMUNICATION', path: '/teacher/parent-complaints' },
  { id: 'management-comms', label: 'Management Comms', icon: Award, group: 'COMMUNICATION', path: '/teacher/management-comms' },
  { id: 'circulars', label: 'Circulars', icon: FileCheck, group: 'COMMUNICATION', path: '/teacher/circulars' },
  { id: 'transit', label: 'Transit', icon: Bus, group: 'SERVICES', path: '/teacher/transit' },
]

export default function Layout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileNav, setMobileNav] = useState(false)

  const user = JSON.parse(
    sessionStorage.getItem('sms_authenticated_user') || '{}'
  )

  const currentPath = location.pathname
  const page = useMemo(() => {
    const pathParts = currentPath.split('/').filter(Boolean)
    if (pathParts.length === 1 && pathParts[0] === 'teacher') return 'dashboard'
    if (pathParts.length > 1) return pathParts[1]
    return 'dashboard'
  }, [currentPath])

  const pageTitle = NAV.find((x) => x.path === currentPath)?.label || 'Teacher Dashboard'

  const navItems = NAV.map(item => ({
    ...item,
  }))

  return (
    <div className='platform-shell teacher-role-shell'>
      <RoleSidebar
        brandTitle='Academic ERP'
        brandSubtitle='Teacher Portal'
        brandIcon={GraduationCap}
        navLabel='MAIN NAVIGATION'
        navItems={navItems}
        currentPage={page}
        onNavigate={(pageId) => {
          const item = NAV.find(n => n.id === pageId)
          if (item) navigate(item.path)
        }}
        mobileNav={mobileNav}
        setMobileNav={setMobileNav}
        user={user}
        userRole='Teacher'
      />
      {mobileNav && (
        <button
          className='platform-nav-scrim'
          aria-label='Close menu'
          onClick={() => setMobileNav(false)}
        />
      )}
      <main className='platform-main'>
        <header className='platform-topbar'>
          <button
            className='platform-menu-toggle'
            onClick={() => setMobileNav(true)}
          >
            <Menu />
          </button>
          <div>
            <span>TEACHER PORTAL</span>
            <h1>{pageTitle}</h1>
          </div>
          <div className='platform-top-actions teacher-header-actions'>
            <button className='teacher-header-icon' type='button' title='Notifications' aria-label='Notifications'>
              <Bell size={18} />
            </button>
            <button className='teacher-header-icon' type='button' title='Settings' aria-label='Settings'>
              <Settings size={18} />
            </button>
            <div className='teacher-header-user'>
              <span>{(user.firstName?.[0] || 'T')}{(user.lastName?.[0] || '')}</span>
              <div>
                <strong>{[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Teacher'}</strong>
                <small>{user.employeeId || 'Teacher'}</small>
              </div>
            </div>
          </div>
        </header>
        
        <div className='teacher-content'>
          {children}
        </div>
      </main>
    </div>
  )
}
