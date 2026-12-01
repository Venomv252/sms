import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  TrendingUp, AlertTriangle, Clock, CheckCircle, FileText,
  Users, Star, Zap, ChevronRight, MapPin, Phone, BookOpen,
  Activity, Award, MessageSquare, Bell, Calendar, BarChart2
} from 'lucide-react'
import StudentSelector from '../components/StudentSelector.jsx'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'

const liveUpdates = [
  { time: 'Today, 10:45 AM', type: 'Attendance', text: 'Student marked Present in Morning Assembly & Roll Call', icon: CheckCircle, color: 'green' },
  { time: 'Today, 09:30 AM', type: 'Academic', text: 'Physics – Chapter 10: Optics & Lens Formula assigned by teacher', icon: BookOpen, color: 'blue' },
  { time: 'Yesterday', type: 'Performance', text: 'Mathematics Unit Test scored high — Top 5% of class', icon: Star, color: 'yellow' },
  { time: 'Feb 20', type: 'Notice', text: 'Pre-Board Study Leave announced: March 1–4. Campus access restricted.', icon: Bell, color: 'orange' },
  { time: 'Feb 19', type: 'Fee', text: 'Term III Fee ₹45,000 due March 15, 2025 — Pay via Portal', icon: AlertTriangle, color: 'red' },
]

const topSubjects = [
  { subject: 'Computer Science (System)', score: 98, grade: 'A1', color: 'var(--primary)' },
  { subject: 'Mathematics (Advanced)', score: 96, grade: 'A1', color: 'var(--primary)' },
  { subject: 'Hindi Course A (Literature)', score: 90, grade: 'A1', color: '#3b82f6' },
  { subject: 'English Language & Literature', score: 88, grade: 'A2', color: '#8b5cf6' },
  { subject: 'Social Sciences (History/Eco/Pol.Sc)', score: 85, grade: 'A2', color: '#f97316' },
]

const pendingActions = [
  { title: 'Countersign Physics assignment', due: 'Today 5 PM', urgent: true },
  { title: 'Term III Fee ₹45,000 pending', due: 'Mar 15, 2025', urgent: true },
  { title: 'Review & sign CBSE Hall Ticket', due: 'Feb 28', urgent: false },
  { title: 'PTM slot booking for Term II review', due: 'Mar 1', urgent: false },
]

const quickStats = [
  { label: 'Attendance', value: '94.2%', sub: '146/155 days', color: 'var(--primary)', icon: CheckCircle, path: '/parent/dashboard/attendance' },
  { label: 'Class Rank', value: '#3', sub: 'of 43 students', color: '#3b82f6', icon: Award, path: '/parent/dashboard/performance' },
  { label: 'Term Paid', value: '₹41,000', sub: 'Paid this Term', color: '#8b5cf6', icon: FileText, path: '/parent/dashboard/fee-payment' },
  { label: 'Pending', value: '2', sub: 'Action Required', color: '#ef4444', icon: AlertTriangle, path: '/parent/dashboard/homework' },
]

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('all')
  const { selectedStudentIds, children, loading: childrenLoading } = useSelectedStudents()
  const [dashboardData, setDashboardData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Get selected child info
  const selectedChild = children.find(child => child.id === selectedStudentIds[0])

  useEffect(() => {
    if (selectedStudentIds.length > 0 && !childrenLoading) {
      loadDashboardData()
    }
  }, [selectedStudentIds, childrenLoading])

  const loadDashboardData = async () => {
    if (selectedStudentIds.length === 0) return
    
    setLoading(true)
    setError('')
    try {
      // Fetch dashboard data for selected students
      const promises = selectedStudentIds.map(studentId =>
        apiGet(`/parent/student/${studentId}/dashboard`).catch(err => {
          console.warn(`Failed to load dashboard for student ${studentId}:`, err)
          return null
        })
      )
      
      const results = await Promise.all(promises)
      
      // Combine data from all selected students
      setDashboardData(results[0]) // For now, show first student's data
    } catch (err) {
      console.error('Error loading dashboard:', err)
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  if (childrenLoading) {
    return (
      <div>
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '18px', marginBottom: '12px' }}>Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Student Selection */}
      <StudentSelector />

      {children.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <Users size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <div style={{ fontSize: '18px', marginBottom: '8px' }}>No Children Found</div>
          <div>Please contact school administration if this is incorrect.</div>
        </div>
      ) : selectedStudentIds.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '18px', marginBottom: '8px' }}>Please Select a Child</div>
          <div>Select one or more children above to view their dashboard.</div>
        </div>
      ) : (
        <>
          {/* Hero / Guardian Greeting */}
          <div className="card mb-20" style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #1a5c3a 100%)', border: 'none' }}>
            <div className="card-body" style={{ padding: '20px 24px' }}>
              <div className="flex items-center justify-between flex-wrap gap-12">
                <div className="flex items-center gap-16">
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 800, color: 'white', flexShrink: 0 }}>
                    {selectedChild?.name?.charAt(0) || 'S'}
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: 600, marginBottom: 2 }}>
                      GUARDIAN PORTAL • {selectedStudentIds.length} {selectedStudentIds.length === 1 ? 'CHILD' : 'CHILDREN'} SELECTED
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: 'white' }}>{selectedChild?.name || 'Student'}</div>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>
                      {selectedChild?.grade && selectedChild?.section 
                        ? `Grade ${selectedChild.grade} - ${selectedChild.section}` 
                        : 'Class Information'} • Roll #{selectedChild?.rollNumber || 'N/A'} • Greenwood High International School
                    </div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 4 }}>
                      Today • Live Sync Active
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-10 flex-wrap">
                  <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: '8px 14px', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', marginBottom: 2 }}>SYNC STATUS</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'white' }}>● Live Sync Active</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: '8px 14px', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', marginBottom: 2 }}>DOCUMENTS</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'white' }}>4 KYC Verified</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: '8px 14px', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', marginBottom: 2 }}>PUNCTUALITY</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'white' }}>99.2% On-Time</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-4 mb-20">
            {quickStats.map((s, i) => {
              const Icon = s.icon
              return (
                <Link key={i} to={s.path} style={{ textDecoration: 'none' }}>
                  <div className="stat-card" style={{ borderLeft: `4px solid ${s.color}`, cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)' }}
                    onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}
                  >
                    <div className="flex items-center justify-between mb-8">
                      <div className="stat-label" style={{ color: s.color }}>{s.label}</div>
                      <Icon size={18} style={{ color: s.color, opacity: 0.7 }} />
                    </div>
                    <div className="stat-value" style={{ fontSize: 30, color: s.color }}>{s.value}</div>
                    <div className="stat-meta">{s.sub}</div>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Main Grid: Live Updates + Actions */}
          <div className="two-col mb-20">
            {/* Live Updates Feed */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Live Updates & Daily Status</div>
                  <div className="card-subtitle">Real-time home-to-school updates • Last synced: just now</div>
                </div>
                <span className="tag tag-green">● Live</span>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {liveUpdates.map((item, i) => {
                  const Icon = item.icon
                  return (
                    <div key={i} className="flex items-start gap-12" style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-light)' }}>
                      <div className={`avatar avatar-sm avatar-${item.color}`} style={{ flexShrink: 0, marginTop: 2, fontSize: 11, width: 28, height: 28 }}>
                        <Icon size={13} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-8 mb-4">
                          <span className={`tag tag-${item.color}`} style={{ fontSize: 10 }}>{item.type}</span>
                          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{item.time}</span>
                        </div>
                        <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{item.text}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Pending Actions & Status */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Today's Commute */}
              {selectedChild?.hasTransport && (
                <div className="card">
                  <div className="card-header" style={{ paddingBottom: 12, paddingTop: 12 }}>
                    <div className="card-title" style={{ fontSize: 14 }}>Today's Commute Status</div>
                    <Link to="/parent/dashboard/commute-bus"><span className="tag tag-green" style={{ cursor: 'pointer', fontSize: 11 }}>Track Live</span></Link>
                  </div>
                  <div className="card-body" style={{ padding: '12px 16px' }}>
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Transport Route</div>
                        <div style={{ fontSize: 14, fontWeight: 700 }}>
                          {selectedChild?.transportAssignment?.route?.routeName || 'Route Assigned'}
                        </div>
                      </div>
                      <div className="tag tag-green">● Active</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Pending Actions */}
              <div className="card">
                <div className="card-header" style={{ paddingTop: 12, paddingBottom: 12 }}>
                  <div className="card-title" style={{ fontSize: 14 }}>Pending Actions</div>
                  <span className="tag tag-red">{pendingActions.length} Tasks</span>
                </div>
                <div className="card-body" style={{ padding: '8px 0' }}>
                  {pendingActions.map((a, i) => (
                    <div key={i} className="flex items-center gap-12" style={{ padding: '10px 16px', borderBottom: i < pendingActions.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
                      <div className="notif-dot" style={{ background: a.urgent ? 'var(--red)' : 'var(--orange)' }}></div>
                      <div className="flex-1 min-w-0">
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{a.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Due: {a.due}</div>
                      </div>
                      {a.urgent && <span className="tag tag-red" style={{ fontSize: 10 }}>Urgent</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Subject Performance */}
          <div className="grid grid-3 mb-20">
            {/* Subject Performance Table */}
            <div className="card" style={{ gridColumn: 'span 1' }}>
              <div className="card-header">
                <div>
                  <div className="card-title">Subject-Wise Performance</div>
                  <div className="card-subtitle">Current Term Progress</div>
                </div>
                <Link to="/parent/dashboard/performance"><span className="tag tag-blue" style={{ cursor: 'pointer', fontSize: 10 }}>View All</span></Link>
              </div>
              <div className="card-body" style={{ padding: '14px 16px' }}>
                {topSubjects.map((s, i) => (
                  <div key={i} style={{ marginBottom: 14 }}>
                    <div className="flex items-center justify-between mb-4">
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.subject}</div>
                      <div className="flex items-center gap-6" style={{ flexShrink: 0 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: s.color }}>{s.score}%</span>
                        <span className="tag tag-green" style={{ fontSize: 10 }}>{s.grade}</span>
                      </div>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${s.score}%`, background: s.color }}></div>
                    </div>
                  </div>
                ))}
                <Link to="/parent/dashboard/performance"><button className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>View Full Report</button></Link>
              </div>
            </div>

            {/* Homework Tasks */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Homework & Assignments</div>
                <Link to="/parent/dashboard/homework"><span className="tag tag-orange" style={{ cursor: 'pointer', fontSize: 10 }}>2 Pending</span></Link>
              </div>
              <div className="card-body" style={{ padding: '12px 16px' }}>
                <div className="urgent-box mb-12">
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--orange)', marginBottom: 6 }}>● OVERDUE</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>Physics – Optics & Lens Formula</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Due Today 5 PM</div>
                </div>
                <div style={{ background: 'var(--border-light)', borderRadius: 8, padding: '10px 12px', marginBottom: 8 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>NOT STARTED</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>Mathematics Problem Set</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Due Friday 3 PM</div>
                </div>
                <Link to="/parent/dashboard/homework"><button className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>View All Homework</button></Link>
              </div>
            </div>

            {/* Fee Summary */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Fee Management</div>
                <Link to="/parent/dashboard/fee-payment"><span className="tag tag-red" style={{ cursor: 'pointer', fontSize: 10 }}>Payment Due</span></Link>
              </div>
              <div className="card-body" style={{ padding: '14px 16px' }}>
                <div className="flex items-end gap-6 mb-4">
                  <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--red)' }}>₹45,000</span>
                  <span className="tag tag-red" style={{ fontSize: 10, marginBottom: 4 }}>Due Soon</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>Due Mar 15 • Term III Installment</div>
                <div className="fee-row" style={{ fontSize: 13, paddingTop: 6 }}>
                  <span>Transport</span><span style={{ fontWeight: 700 }}>₹5,000</span>
                </div>
                <div className="fee-row" style={{ fontSize: 13 }}>
                  <span>Tuition</span><span style={{ fontWeight: 700 }}>₹28,000</span>
                </div>
                <div className="fee-row" style={{ fontSize: 13 }}>
                  <span>Labs & Activities</span><span style={{ fontWeight: 700 }}>₹6,500</span>
                </div>
                <div className="fee-row" style={{ fontSize: 13 }}>
                  <span>IT & Digital</span><span style={{ fontWeight: 700 }}>₹3,500</span>
                </div>
                <div className="fee-row" style={{ fontSize: 13 }}>
                  <span>Assessments</span><span style={{ fontWeight: 700 }}>₹2,000</span>
                </div>
                <div style={{ borderTop: '2px solid var(--primary)', paddingTop: 10, marginTop: 6, display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 15 }}>
                  <span>Total Due</span><span style={{ color: 'var(--red)' }}>₹45,000</span>
                </div>
                <Link to="/parent/dashboard/fee-payment"><button className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}>Pay Now</button></Link>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="grid grid-2 mb-20">
            <div className="card">
              <div className="card-header">
                <div className="card-title">Quick Actions</div>
              </div>
              <div className="card-body" style={{ padding: '14px 16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                  <Link to="/parent/dashboard/attendance" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <CheckCircle size={14} /> Attendance
                  </Link>
                  <Link to="/parent/dashboard/results" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <Award size={14} /> Results
                  </Link>
                  <Link to="/parent/dashboard/homework" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <BookOpen size={14} /> Homework
                  </Link>
                  <Link to="/parent/dashboard/timetable" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <Calendar size={14} /> Timetable
                  </Link>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Communication</div>
              </div>
              <div className="card-body" style={{ padding: '14px 16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                  <Link to="/parent/dashboard/notice-board" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <Bell size={14} /> Notices
                  </Link>
                  <Link to="/parent/dashboard/query-helpdesk" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <MessageSquare size={14} /> Helpdesk
                  </Link>
                  <Link to="/parent/dashboard/ptm-scheduler" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <Clock size={14} /> PTM
                  </Link>
                  <Link to="/parent/dashboard/teacher-remarks" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <Star size={14} /> Remarks
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
