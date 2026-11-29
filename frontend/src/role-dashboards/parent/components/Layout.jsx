import React, { useState, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Calendar, ClipboardCheck, BookOpen, FileText,
  TrendingUp, User, Bell, MessageSquare, DollarSign, Bus,
  Menu, GraduationCap, Settings, Award, Mail, FileCheck
} from 'lucide-react'
import RoleSidebar from '../../../components/RoleSidebar.jsx'
import '../../../role-dashboards/admin.css'
import './parent-theme.css'

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'OVERVIEW', path: '/parent' },
  { id: 'profile', label: 'Profile', icon: User, group: 'OVERVIEW', path: '/parent/profile' },
  { id: 'schedule', label: 'Schedule', icon: Calendar, group: 'ACADEMICS', path: '/parent/schedule' },
  { id: 'attendance', label: 'Attendance', icon: ClipboardCheck, group: 'ACADEMICS', path: '/parent/attendance' },
  { id: 'homework', label: 'Homework', icon: BookOpen, group: 'ACADEMICS', path: '/parent/homework' },
  { id: 'results', label: 'Results', icon: FileText, group: 'PERFORMANCE', path: '/parent/results' },
  { id: 'performance', label: 'Performance', icon: TrendingUp, group: 'PERFORMANCE', path: '/parent/performance' },
  { id: 'fees', label: 'Fees', icon: DollarSign, group: 'FINANCIAL', path: '/parent/fees' },
  { id: 'transport', label: 'Transport', icon: Bus, group: 'SERVICES', path: '/parent/transport' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'COMMUNICATION', path: '/parent/notifications' },
  { id: 'announcements', label: 'Announcements', icon: Award, group: 'COMMUNICATION', path: '/parent/announcements' },
  { id: 'complaints', label: 'Complaints', icon: Mail, group: 'COMMUNICATION', path: '/parent/complaints' },
  { id: 'circulars', label: 'Circulars', icon: FileCheck, group: 'COMMUNICATION', path: '/parent/circulars' },
  { id: 'messages', label: 'Messages', icon: MessageSquare, group: 'COMMUNICATION', path: '/parent/messages' },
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
    if (pathParts.length === 1 && pathParts[0] === 'parent') return 'dashboard'
    if (pathParts.length > 1) return pathParts[1]
    return 'dashboard'
  }, [currentPath])

  const pageTitle = NAV.find((x) => x.path === currentPath)?.label || 'Parent Dashboard'

  const navItems = NAV.map(item => ({
    ...item,
  }))

  return (
    <div className='platform-shell parent-role-shell'>
      <RoleSidebar
        brandTitle='Academic ERP'
        brandSubtitle='Parent Portal'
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
        userRole='Parent'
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
            <span>PARENT PORTAL</span>
            <h1>{pageTitle}</h1>
          </div>
          <div className='platform-top-actions parent-header-actions'>
            <button className='parent-header-icon' type='button' title='Notifications' aria-label='Notifications'>
              <Bell size={18} />
            </button>
            <button className='parent-header-icon' type='button' title='Settings' aria-label='Settings'>
              <Settings size={18} />
            </button>
            <div className='parent-header-user'>
              <span>{(user.firstName?.[0] || 'P')}{(user.lastName?.[0] || '')}</span>
              <div>
                <strong>{[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Parent'}</strong>
                <small>{user.email || 'Parent'}</small>
              </div>
            </div>
          </div>
        </header>
        
        <div className='parent-content'>
          {children}
        </div>
      </main>
    </div>
  )
}
