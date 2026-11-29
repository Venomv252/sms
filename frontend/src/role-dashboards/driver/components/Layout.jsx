import React, { useState, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, MapPin, Users, Radio, Wrench,
  Wallet, AlertTriangle, Phone, Menu, Truck,
  Bell, Settings, RefreshCw, Route, Plus
} from 'lucide-react'
import RoleSidebar from '../../../components/RoleSidebar.jsx'
import '../../../role-dashboards/admin.css'
import './driver-theme.css'

const NAV = [
  { id: 'cockpit', label: 'Driver Cockpit', icon: LayoutDashboard, group: 'DASHBOARD', path: '/driver' },
  { id: 'my-routes', label: 'My Routes', icon: Route, group: 'ROUTE MANAGEMENT', path: '/driver/my-routes' },
  { id: 'create-route', label: 'Create Route', icon: Plus, group: 'ROUTE MANAGEMENT', path: '/driver/create-route' },
  { id: 'route-waypoints', label: 'Route & Waypoints', icon: MapPin, group: 'TRANSPORT', path: '/driver/route-waypoints' },
  { id: 'student-roster', label: 'Student Roster', icon: Users, group: 'TRANSPORT', path: '/driver/student-roster' },
  { id: 'fleet-proximity', label: 'Fleet Proximity', icon: Radio, group: 'TRANSPORT', path: '/driver/fleet-proximity' },
  { id: 'breakdown', label: 'Breakdown', icon: Wrench, group: 'VEHICLE', path: '/driver/breakdown' },
  { id: 'fuel-expense', label: 'Fuel & Expenses', icon: Wallet, group: 'VEHICLE', path: '/driver/fuel-expense' },
  { id: 'incidents', label: 'Incidents', icon: AlertTriangle, group: 'SAFETY', path: '/driver/incidents' },
  { id: 'emergency-hotlines', label: 'Emergency', icon: Phone, group: 'SAFETY', path: '/driver/emergency-hotlines' },
]

export default function Layout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileNav, setMobileNav] = useState(false)

  // Get user from sessionStorage
  const user = JSON.parse(
    sessionStorage.getItem("sms_authenticated_user") || "{}"
  )

  // Determine current page from route
  const currentPath = location.pathname
  const page = useMemo(() => {
    const pathParts = currentPath.split('/').filter(Boolean)
    if (pathParts.length === 1 && pathParts[0] === 'driver') return 'cockpit'
    if (pathParts.length > 1) {
      // Handle create-route with or without id parameter
      if (pathParts[1] === 'create-route') return 'create-route'
      return pathParts[1]
    }
    return 'cockpit'
  }, [currentPath])

  // Get page title
  const pageTitle = NAV.find((x) => x.path === currentPath)?.label || 'Driver Dashboard'

  // Prepare navigation items for RoleSidebar
  const navItems = NAV.map(item => ({
    ...item,
  }))

  return (
    <div className="platform-shell driver-role-shell">
      <RoleSidebar
        brandTitle="Transport ERP"
        brandSubtitle="Driver Portal"
        brandIcon={Truck}
        navLabel="MAIN NAVIGATION"
        navItems={navItems}
        currentPage={page}
        onNavigate={(pageId) => {
          const item = NAV.find(n => n.id === pageId)
          if (item) navigate(item.path)
        }}
        mobileNav={mobileNav}
        setMobileNav={setMobileNav}
        user={user}
        userRole="Driver"
      />
      {mobileNav && (
        <button
          className="platform-nav-scrim"
          aria-label="Close menu"
          onClick={() => setMobileNav(false)}
        />
      )}
      <main className="platform-main">
        <header className="platform-topbar">
          <button
            className="platform-menu-toggle"
            onClick={() => setMobileNav(true)}
          >
            <Menu />
          </button>
          <div>
            <span>DRIVER PORTAL</span>
            <h1>{pageTitle}</h1>
          </div>
          <div className="platform-top-actions driver-header-actions">
            <button className="driver-header-icon" type="button" title="Notifications" aria-label="Notifications">
              <Bell size={18} />
            </button>
            <button className="driver-header-icon" type="button" title="Settings" aria-label="Settings">
              <Settings size={18} />
            </button>
            <div className="driver-header-user">
              <span>{(user.firstName?.[0] || 'D')}{(user.lastName?.[0] || '')}</span>
              <div>
                <strong>{[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Driver'}</strong>
                <small>{user.employeeId || 'Driver'}</small>
              </div>
            </div>
          </div>
        </header>
        
        <div className="driver-content">
          {children}
        </div>
      </main>
    </div>
  )
}
