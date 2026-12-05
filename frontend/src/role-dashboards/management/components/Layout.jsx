import React, { useState, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, FileText, Users, DollarSign, BarChart2,
  Award, Calendar, Briefcase, UserCheck, CreditCard, Receipt,
  TrendingUp, Package, Truck, Heart, Siren, MessageSquare,
  Menu, Building2, Bell, Settings
} from 'lucide-react'
import RoleSidebar from '../../../components/RoleSidebar.jsx'
import '../../../role-dashboards/admin.css'
import './management-theme.css'

const NAV = [
  { id: 'cockpit', label: 'Management Cockpit', icon: LayoutDashboard, group: 'OVERVIEW', path: '/management/dashboard' },
  { id: 'executive-summary', label: 'Executive Summary', icon: FileText, group: 'OVERVIEW', path: '/management/dashboard/executive-summary' },
  { id: 'students', label: 'Student Registry', icon: Users, group: 'STUDENTS & ACADEMICS', path: '/management/dashboard/students' },
  { id: 'fees', label: 'Fees & Defaulters', icon: DollarSign, group: 'STUDENTS & ACADEMICS', path: '/management/dashboard/fees' },
  { id: 'results', label: 'Results & Marks', icon: BarChart2, group: 'STUDENTS & ACADEMICS', path: '/management/dashboard/results' },
  { id: 'certificates', label: 'TC & Certificates', icon: Award, group: 'STUDENTS & ACADEMICS', path: '/management/dashboard/certificates' },
  { id: 'timetable', label: 'Timetable & Routine', icon: Calendar, group: 'STUDENTS & ACADEMICS', path: '/management/dashboard/timetable' },
  { id: 'faculty', label: 'Faculty & Teachers', icon: Briefcase, group: 'STAFF & HR', path: '/management/dashboard/faculty' },
  { id: 'support-staff', label: 'Support Staff', icon: UserCheck, group: 'STAFF & HR', path: '/management/dashboard/support-staff' },
  { id: 'payroll', label: 'Payroll & Salary', icon: CreditCard, group: 'STAFF & HR', path: '/management/dashboard/payroll' },
  { id: 'fee-collection', label: 'Fee Collection', icon: Receipt, group: 'FINANCE & OPERATIONS', path: '/management/dashboard/fee-collection' },
  { id: 'bills', label: 'Bills & Expenditure', icon: DollarSign, group: 'FINANCE & OPERATIONS', path: '/management/dashboard/bills' },
  { id: 'financial-reports', label: 'Financial Reports', icon: TrendingUp, group: 'FINANCE & OPERATIONS', path: '/management/dashboard/financial-reports' },
  { id: 'inventory', label: 'Inventory', icon: Package, group: 'FINANCE & OPERATIONS', path: '/management/dashboard/inventory' },
  { id: 'transport', label: 'Transport & Fleet', icon: Truck, group: 'CAMPUS SAFETY', path: '/management/dashboard/transport' },
  { id: 'medical', label: 'Medical & Infirmary', icon: Heart, group: 'CAMPUS SAFETY', path: '/management/dashboard/medical' },
  { id: 'emergency', label: 'Emergency Services', icon: Siren, group: 'CAMPUS SAFETY', path: '/management/dashboard/emergency' },
  { id: 'parent-inquiries', label: 'Parent Inquiries', icon: MessageSquare, group: 'GOVERNANCE', path: '/management/dashboard/parent-inquiries' },
]

export default function Layout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileNav, setMobileNav] = useState(false)

  const user = JSON.parse(
    sessionStorage.getItem('sms_authenticated_user') || '{}'
  )

  const currentPath = location.pathname
  
  // Determine current page from URL
  const currentPage = useMemo(() => {
    const navItem = NAV.find(item => item.path === currentPath)
    return navItem ? navItem.id : 'cockpit'
  }, [currentPath])

  const pageTitle = NAV.find((x) => x.path === currentPath)?.label || 'Management Dashboard'

  const navItems = NAV.map(item => ({
    ...item,
  }))

  return (
    <div className='platform-shell management-role-shell'>
      <RoleSidebar
        brandTitle='Management Portal'
        brandSubtitle='Institutional ERP'
        brandIcon={Building2}
        navLabel='MANAGEMENT NAVIGATION'
        navItems={navItems}
        currentPage={currentPage}
        onNavigate={(pageId) => {
          const item = NAV.find(n => n.id === pageId)
          if (item) {
            navigate(item.path)
            setMobileNav(false)
          }
        }}
        mobileNav={mobileNav}
        setMobileNav={setMobileNav}
        user={user}
        userRole='Management'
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
            <span>MANAGEMENT PORTAL</span>
            <h1>{pageTitle}</h1>
          </div>
          <div className='platform-top-actions management-header-actions'>
            <button className='management-header-icon' type='button' title='Notifications' aria-label='Notifications'>
              <Bell size={18} />
            </button>
            <button className='management-header-icon' type='button' title='Settings' aria-label='Settings'>
              <Settings size={18} />
            </button>
            <div className='management-header-user'>
              <span>{(user.firstName?.[0] || 'M')}{(user.lastName?.[0] || '')}</span>
              <div>
                <strong>{[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Management'}</strong>
                <small>Director</small>
              </div>
            </div>
          </div>
        </header>
        
        <div className='management-content'>
          {children}
        </div>
      </main>
    </div>
  )
}
