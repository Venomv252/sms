import React, { useState } from 'react'
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Activity, CheckSquare, BarChart2,
  BookOpen, Calendar, Award, Bell, MessageSquare,
  DollarSign, Bus, ChevronDown, Menu, X, GraduationCap, Users, LogOut
} from 'lucide-react'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { useSchool } from '../../context/SchoolContext.jsx'
import { clearApiSession } from '../../api.js'

const navItems = [
  { section: 'OVERVIEW' },
  { label: 'Dashboard',                    path: '/parent/dashboard',                     icon: LayoutDashboard },
  { label: 'Child Daily Summary',          path: '/parent/dashboard/child-daily-pulse',   icon: Activity },

  { section: 'ACADEMICS' },
  { label: 'Attendance',                   path: '/parent/dashboard/attendance',          icon: CheckSquare },
  { label: 'Performance & Reports',        path: '/parent/dashboard/performance',         icon: BarChart2 },
  { label: 'Homework & Assignments',       path: '/parent/dashboard/homework',            icon: BookOpen },
  { label: 'Exam Schedule & Results',      path: '/parent/dashboard/results',             icon: Award },
  { label: 'Timetable',                    path: '/parent/dashboard/timetable',           icon: Calendar },

  { section: 'COMMUNICATION' },
  { label: 'Notices & Announcements',      path: '/parent/dashboard/notice-board',        icon: Bell },
  { label: 'Messages & Support',           path: '/parent/dashboard/query-helpdesk',      icon: MessageSquare },

  { section: 'SERVICES' },
  { label: 'Fee Payments',                 path: '/parent/dashboard/fee-payment',         icon: DollarSign },
  { label: 'Transport & Bus Tracking',     path: '/parent/dashboard/commute-bus',         icon: Bus },
  { label: 'Family Profile',               path: '/parent/dashboard/family-profile',      icon: Users },
]

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [studentDropdownOpen, setStudentDropdownOpen] = useState(false)
  const { selectedStudentIds, setSelectedStudentIds, children, loading } = useSelectedStudents()
  const { school, loading: schoolLoading } = useSchool()
  const navigate = useNavigate()

  // Get authenticated user data
  const user = JSON.parse(sessionStorage.getItem('sms_authenticated_user') || '{}')
  const parentName = user.firstName && user.lastName 
    ? `${user.firstName} ${user.lastName}` 
    : 'Guardian'

  const closeSidebar = () => setSidebarOpen(false)

  // Get the currently selected student (single selection for now)
  const selectedStudent = children.find(child => selectedStudentIds.includes(child.id))

  // Get student name - handles both direct name field and user.firstName/lastName structure
  const getStudentName = () => {
    if (!selectedStudent) return 'No Student Selected'
    
    // Check if student has direct name field
    if (selectedStudent.name) return selectedStudent.name
    
    // Check if student has user object with firstName/lastName
    if (selectedStudent.user?.firstName && selectedStudent.user?.lastName) {
      return `${selectedStudent.user.firstName} ${selectedStudent.user.lastName}`
    }
    
    // Fallback
    return 'Student'
  }

  // Get student initials
  const getStudentInitials = () => {
    const name = getStudentName()
    if (name === 'No Student Selected' || name === 'Student') return 'ST'
    
    const names = name.split(' ')
    if (names.length >= 2) {
      return names[0][0] + names[names.length - 1][0]
    }
    return name.substring(0, 2).toUpperCase()
  }

  // Get parent initials
  const getParentInitials = () => {
    if (!user.firstName) return 'PA'
    if (user.firstName && user.lastName) {
      return user.firstName[0] + user.lastName[0]
    }
    return user.firstName.substring(0, 2).toUpperCase()
  }

  // Get school initials for logo
  const getSchoolInitials = () => {
    if (!school?.name) return 'SI'
    const words = school.name.split(' ')
    if (words.length >= 2) {
      return words[0][0] + words[1][0]
    }
    return school.name.substring(0, 2).toUpperCase()
  }

  // Get short school name
  const getShortSchoolName = () => {
    if (!school?.name) return 'School'
    const words = school.name.split(' ')
    // Return first 2-3 words for shorter names
    if (words.length <= 3) return school.name
    return words.slice(0, 2).join(' ')
  }

  const handleStudentSelect = (studentId) => {
    setSelectedStudentIds([studentId])
    setStudentDropdownOpen(false)
  }

  const handleLogout = () => {
    clearApiSession()
    navigate('/login')
    // Reload to clear all state
    window.location.reload()
  }

  return (
    <div className="app-layout">

      {/* ── Overlay ── */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />

      {/* ── Sidebar ── */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">{schoolLoading ? '...' : getSchoolInitials()}</div>
          <div className="logo-text">
            <h2>{schoolLoading ? 'Loading...' : getShortSchoolName()}</h2>
            <p>ERP Parent Portal</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item, idx) => {
            if (item.section) {
              return <div key={idx} className="nav-section-label">{item.section}</div>
            }
            const Icon = item.icon
            // Use 'end' prop for Dashboard to match only exact path
            const isExactMatch = item.path === '/parent/dashboard'
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={isExactMatch}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                onClick={closeSidebar}
              >
                <Icon size={15} />
                {item.label}
              </NavLink>
            )
          })}
        </nav>

        {/* Logout Button */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-light)' }}>
          <button
            onClick={handleLogout}
            className="nav-item"
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              textAlign: 'left',
              color: 'var(--red)',
              fontWeight: 500
            }}
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">{getStudentInitials()}</div>
          <div className="user-info">
            <h4>{getStudentName()}</h4>
            <p>
              {selectedStudent 
                ? `Grade ${selectedStudent.grade}-${selectedStudent.section}${selectedStudent.rollNumber ? ` · Roll ${selectedStudent.rollNumber}` : ''}`
                : 'Select a student above'
              }
            </p>
          </div>
          <ChevronDown size={13} style={{ marginLeft: 'auto', color: 'var(--text-muted)', flexShrink: 0 }} />
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="main-content">

        {/* ── Topbar ── */}
        <header className="topbar">
          <div className="topbar-left">
            {/* Hamburger */}
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(v => !v)}
              aria-label="Toggle menu"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            {/* Student Selection Dropdown */}
            <div className="student-selector" style={{ position: 'relative' }}>
              <button 
                className="topbar-chip secondary" 
                style={{ 
                  minWidth: 0, 
                  overflow: 'hidden', 
                  textOverflow: 'ellipsis',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-primary)'
                }}
                onClick={() => setStudentDropdownOpen(!studentDropdownOpen)}
              >
                <GraduationCap size={12} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>
                  {loading ? 'Loading...' : selectedStudent ? `${getStudentName()} – Grade ${selectedStudent.grade}-${selectedStudent.section}` : 'Select Student'}
                </span>
                <ChevronDown size={12} style={{ flexShrink: 0 }} />
              </button>

              {/* Dropdown Menu */}
              {studentDropdownOpen && children.length > 0 && (
                <>
                  <div 
                    style={{
                      position: 'fixed',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      zIndex: 998
                    }}
                    onClick={() => setStudentDropdownOpen(false)}
                  />
                  <div 
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 4px)',
                      left: 0,
                      minWidth: '250px',
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      zIndex: 999,
                      maxHeight: '300px',
                      overflowY: 'auto'
                    }}
                  >
                    {children.map((child) => {
                      // Get child name - handle both direct name and user.firstName/lastName
                      const childName = child.name || (child.user?.firstName && child.user?.lastName 
                        ? `${child.user.firstName} ${child.user.lastName}` 
                        : 'Student')
                      const childInitial = childName.charAt(0).toUpperCase()
                      
                      return (
                        <button
                          key={child.id}
                          onClick={() => handleStudentSelect(child.id)}
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            border: 'none',
                            background: selectedStudentIds.includes(child.id) ? 'var(--bg-secondary)' : 'transparent',
                            textAlign: 'left',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            borderBottom: '1px solid var(--border-color)',
                            transition: 'background 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            if (!selectedStudentIds.includes(child.id)) {
                              e.currentTarget.style.background = 'var(--bg-hover)'
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!selectedStudentIds.includes(child.id)) {
                              e.currentTarget.style.background = 'transparent'
                            }
                          }}
                        >
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: 'var(--primary-color)',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 'bold',
                            fontSize: '13px',
                            flexShrink: 0
                          }}>
                            {childInitial}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 500, fontSize: '13px', color: 'var(--text-primary)' }}>
                              {childName}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              Grade {child.grade}-{child.section} · Roll {child.rollNumber}
                            </div>
                          </div>
                          {selectedStudentIds.includes(child.id) && (
                            <div style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>✓</div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="topbar-right">
            <div className="topbar-user">
              <div className="topbar-user-avatar">{getParentInitials()}</div>
              <div className="topbar-user-info">
                <h4>{parentName}</h4>
                <p>Guardian Account</p>
              </div>
              <ChevronDown size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            </div>
          </div>
        </header>

        {/* ── Page content ── */}
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
