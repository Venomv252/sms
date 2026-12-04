import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  TrendingUp, AlertTriangle, Clock, CheckCircle, FileText,
  Users, Star, Zap, ChevronRight, MapPin, Phone, BookOpen,
  Activity, Award, MessageSquare, Bell, Calendar, BarChart2, Loader
} from 'lucide-react'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { useSchool } from '../../context/SchoolContext.jsx'
import { apiGet } from '../../api.js'

export default function Dashboard() {
  const { selectedStudentIds, children, loading: childrenLoading } = useSelectedStudents()
  const { school } = useSchool()
  
  // State for all dashboard data
  const [attendance, setAttendance] = useState([])
  const [homework, setHomework] = useState([])
  const [results, setResults] = useState([])
  const [fees, setFees] = useState([])
  const [notices, setNotices] = useState([])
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
      // Fetch all data in parallel
      const [attendanceRes, homeworkRes, resultsRes, feesRes, noticesRes] = await Promise.all([
        apiGet('/attendance').catch(() => ({ data: [] })),
        apiGet('/homework').catch(() => ({ data: [] })),
        apiGet('/results').catch(() => ({ data: [] })),
        apiGet('/fees').catch(() => ({ data: [] })),
        apiGet('/notices').catch(() => ({ data: [] }))
      ])
      
      // Filter data for selected student
      const studentId = selectedStudentIds[0]
      
      setAttendance((attendanceRes.data || []).filter(a => a.studentId === studentId))
      setHomework((homeworkRes.data || []).filter(hw => {
        // Check if homework is for student's class
        return hw.class?.grade === selectedChild?.grade && 
               hw.class?.section === selectedChild?.section
      }))
      setResults((resultsRes.data || []).filter(r => r.studentId === studentId))
      setFees((feesRes.data || []).filter(f => f.studentId === studentId))
      setNotices(noticesRes.data || [])
      
    } catch (err) {
      console.error('Error loading dashboard:', err)
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  // Calculate attendance percentage
  const calculateAttendanceStats = () => {
    if (attendance.length === 0) return { percentage: 0, present: 0, total: 0 }
    const present = attendance.filter(a => a.status === 'PRESENT').length
    const percentage = ((present / attendance.length) * 100).toFixed(1)
    return { percentage, present, total: attendance.length }
  }

  // Calculate average score from results
  const calculateAverageScore = () => {
    if (results.length === 0) return 0
    const totalPercentage = results.reduce((sum, r) => {
      const percentage = (r.theoryMarks + r.internalMarks) / r.totalMarks * 100
      return sum + percentage
    }, 0)
    return (totalPercentage / results.length).toFixed(1)
  }

  // Get pending homework count
  const getPendingHomework = () => {
    const now = new Date()
    return homework.filter(hw => {
      const submission = hw.submissions?.find(s => s.studentId === selectedStudentIds[0])
      return !submission || submission.status === 'NOT_STARTED'
    })
  }

  // Get pending fees
  const getPendingFees = () => {
    return fees.filter(f => f.status !== 'PAID')
  }

  // Get total pending fee amount
  const getTotalPendingFees = () => {
    return getPendingFees().reduce((sum, f) => sum + parseFloat(f.amount || 0), 0)
  }

  // Get recent activity/updates
  const getRecentUpdates = () => {
    const updates = []
    
    // Add recent attendance
    if (attendance.length > 0) {
      const latest = attendance[0]
      updates.push({
        time: new Date(latest.date).toLocaleDateString(),
        type: 'Attendance',
        text: `Student marked ${latest.status} ${latest.remarks ? `- ${latest.remarks}` : ''}`,
        icon: CheckCircle,
        color: latest.status === 'PRESENT' ? 'green' : 'orange'
      })
    }
    
    // Add recent homework
    const recentHomework = homework.slice(0, 2)
    recentHomework.forEach(hw => {
      updates.push({
        time: new Date(hw.dueDate).toLocaleDateString(),
        type: 'Homework',
        text: `${hw.subject?.name || 'Subject'}: ${hw.title}`,
        icon: BookOpen,
        color: new Date(hw.dueDate) < new Date() ? 'red' : 'blue'
      })
    })
    
    // Add recent results
    if (results.length > 0) {
      const latest = results[0]
      const percentage = ((latest.theoryMarks + latest.internalMarks) / latest.totalMarks * 100).toFixed(1)
      updates.push({
        time: new Date(latest.createdAt).toLocaleDateString(),
        type: 'Results',
        text: `${latest.subject?.name || 'Subject'} ${latest.examType}: ${percentage}% (Grade ${latest.grade})`,
        icon: Star,
        color: percentage >= 90 ? 'green' : percentage >= 75 ? 'blue' : 'orange'
      })
    }
    
    // Add recent notices
    const recentNotices = notices.slice(0, 2)
    recentNotices.forEach(notice => {
      updates.push({
        time: new Date(notice.publishDate).toLocaleDateString(),
        type: 'Notice',
        text: notice.title,
        icon: Bell,
        color: notice.priority === 'HIGH' ? 'red' : notice.priority === 'MEDIUM' ? 'orange' : 'blue'
      })
    })
    
    // Sort by date (newest first) and limit to 5
    return updates.slice(0, 5)
  }

  // Get subject-wise performance from results
  const getSubjectPerformance = () => {
    if (results.length === 0) return []
    
    // Group results by subject
    const subjectMap = new Map()
    results.forEach(result => {
      const subjectName = result.subject?.name || 'Unknown Subject'
      if (!subjectMap.has(subjectName)) {
        subjectMap.set(subjectName, [])
      }
      subjectMap.get(subjectName).push(result)
    })
    
    // Calculate average for each subject
    const subjectPerformance = []
    subjectMap.forEach((resultList, subjectName) => {
      const avgPercentage = resultList.reduce((sum, r) => {
        return sum + ((r.theoryMarks + r.internalMarks) / r.totalMarks * 100)
      }, 0) / resultList.length
      
      const latestGrade = resultList[resultList.length - 1].grade
      
      subjectPerformance.push({
        subject: subjectName,
        score: avgPercentage.toFixed(0),
        grade: latestGrade,
        color: avgPercentage >= 90 ? 'var(--primary)' : avgPercentage >= 75 ? '#3b82f6' : '#f59e0b'
      })
    })
    
    // Sort by score descending
    return subjectPerformance.sort((a, b) => b.score - a.score).slice(0, 5)
  }

  const attendanceStats = calculateAttendanceStats()
  const avgScore = calculateAverageScore()
  const pendingHomework = getPendingHomework()
  const pendingFees = getPendingFees()
  const totalPendingFees = getTotalPendingFees()
  const recentUpdates = getRecentUpdates()
  const subjectPerformance = getSubjectPerformance()

  const quickStats = [
    { label: 'Attendance', value: attendanceStats.total > 0 ? `${attendanceStats.percentage}%` : '0%', sub: attendanceStats.total > 0 ? `${attendanceStats.present}/${attendanceStats.total} days` : 'No data', color: 'var(--primary)', icon: CheckCircle, path: '/parent/dashboard/attendance' },
    { label: 'Avg Score', value: results.length > 0 ? `${avgScore}%` : '0%', sub: `${results.length} assessment${results.length !== 1 ? 's' : ''}`, color: '#3b82f6', icon: Award, path: '/parent/dashboard/performance' },
    { label: 'Pending Fees', value: `₹${totalPendingFees.toLocaleString()}`, sub: `${pendingFees.length} payment${pendingFees.length !== 1 ? 's' : ''}`, color: '#8b5cf6', icon: FileText, path: '/parent/dashboard/fee-payment' },
    { label: 'Homework', value: `${pendingHomework.length}`, sub: pendingHomework.length === 1 ? '1 Pending task' : `${pendingHomework.length} Pending tasks`, color: '#ef4444', icon: AlertTriangle, path: '/parent/dashboard/homework' },
  ]

  if (childrenLoading) {
    return (
      <div>
        {/* Hero Skeleton */}
        <div className="card mb-20" style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #1a5c3a 100%)', border: 'none' }}>
          <div className="card-body" style={{ padding: '20px 24px' }}>
            <div className="flex items-center justify-between flex-wrap gap-12">
              <div className="flex items-center gap-16">
                <div className="skeleton-loading" style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }}></div>
                <div style={{ flex: 1 }}>
                  <div className="skeleton-loading" style={{ width: 200, height: 12, marginBottom: 8, background: 'rgba(255,255,255,0.2)', borderRadius: 4 }}></div>
                  <div className="skeleton-loading" style={{ width: 160, height: 20, marginBottom: 8, background: 'rgba(255,255,255,0.3)', borderRadius: 4 }}></div>
                  <div className="skeleton-loading" style={{ width: 280, height: 12, marginBottom: 6, background: 'rgba(255,255,255,0.2)', borderRadius: 4 }}></div>
                  <div className="skeleton-loading" style={{ width: 120, height: 10, background: 'rgba(255,255,255,0.15)', borderRadius: 4 }}></div>
                </div>
              </div>
              <div className="flex items-center gap-10 flex-wrap">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton-loading" style={{ width: 80, height: 48, borderRadius: 8, background: 'rgba(255,255,255,0.15)' }}></div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats Skeleton */}
        <div className="grid grid-4 mb-20">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="stat-card" style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="flex items-center justify-between mb-8">
                <div className="skeleton-loading" style={{ width: 80, height: 12, borderRadius: 4 }}></div>
                <div className="skeleton-loading" style={{ width: 18, height: 18, borderRadius: '50%' }}></div>
              </div>
              <div className="skeleton-loading" style={{ width: 100, height: 32, marginBottom: 8, borderRadius: 4 }}></div>
              <div className="skeleton-loading" style={{ width: 120, height: 10, borderRadius: 4 }}></div>
            </div>
          ))}
        </div>

        {/* Two Column Grid Skeleton */}
        <div className="two-col mb-20">
          {/* Left Card */}
          <div className="card">
            <div className="card-header">
              <div style={{ flex: 1 }}>
                <div className="skeleton-loading" style={{ width: 160, height: 16, marginBottom: 6, borderRadius: 4 }}></div>
                <div className="skeleton-loading" style={{ width: 140, height: 12, borderRadius: 4 }}></div>
              </div>
              <div className="skeleton-loading" style={{ width: 60, height: 20, borderRadius: 20 }}></div>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-start gap-12" style={{ padding: '14px 20px', borderBottom: i < 3 ? '1px solid var(--border-light)' : 'none' }}>
                  <div className="skeleton-loading" style={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0 }}></div>
                  <div style={{ flex: 1 }}>
                    <div className="flex items-center gap-8 mb-4">
                      <div className="skeleton-loading" style={{ width: 60, height: 16, borderRadius: 20 }}></div>
                      <div className="skeleton-loading" style={{ width: 80, height: 12, borderRadius: 4 }}></div>
                    </div>
                    <div className="skeleton-loading" style={{ width: '100%', height: 12, borderRadius: 4 }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[1, 2].map((cardIndex) => (
              <div key={cardIndex} className="card">
                <div className="card-header" style={{ paddingTop: 12, paddingBottom: 12 }}>
                  <div className="skeleton-loading" style={{ width: 120, height: 14, borderRadius: 4 }}></div>
                  <div className="skeleton-loading" style={{ width: 50, height: 20, borderRadius: 20 }}></div>
                </div>
                <div className="card-body" style={{ padding: '8px 0' }}>
                  {[1, 2].map((i) => (
                    <div key={i} className="flex items-center gap-12" style={{ padding: '10px 16px', borderBottom: i < 2 ? '1px solid var(--border-light)' : 'none' }}>
                      <div className="skeleton-loading" style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0 }}></div>
                      <div style={{ flex: 1 }}>
                        <div className="skeleton-loading" style={{ width: '90%', height: 14, marginBottom: 6, borderRadius: 4 }}></div>
                        <div className="skeleton-loading" style={{ width: '70%', height: 12, borderRadius: 4 }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      {children.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <Users size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <div style={{ fontSize: '18px', marginBottom: '8px' }}>No Children Found</div>
          <div>Please contact school administration if this is incorrect.</div>
        </div>
      ) : selectedStudentIds.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <Users size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <div style={{ fontSize: '18px', marginBottom: '8px' }}>Please Select a Child</div>
          <div>Use the dropdown in the top navigation bar to select a child.</div>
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
                    <div style={{ fontSize: 22, fontWeight: 800, color: 'white' }}>
                      {selectedChild?.user?.firstName} {selectedChild?.user?.lastName}
                    </div>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>
                      {selectedChild?.grade && selectedChild?.section 
                        ? `Grade ${selectedChild.grade} - ${selectedChild.section}` 
                        : 'Class Information'} • Roll #{selectedChild?.rollNumber || 'N/A'} • {school?.name || 'School'}
                    </div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 4 }}>
                      {loading ? 'Loading data...' : 'Live data loaded'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-10 flex-wrap">
                  <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: '8px 14px', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', marginBottom: 2 }}>ATTENDANCE</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'white' }}>
                      {loading ? '...' : attendanceStats.total > 0 ? `${attendanceStats.percentage}%` : 'N/A'}
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: '8px 14px', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', marginBottom: 2 }}>AVG SCORE</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'white' }}>
                      {loading ? '...' : results.length > 0 ? `${avgScore}%` : 'N/A'}
                    </div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 8, padding: '8px 14px', textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', marginBottom: 2 }}>HOMEWORK</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'white' }}>
                      {loading ? '...' : `${pendingHomework.length} Pending`}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Show subtle loading indicator at top if loading */}
          {loading && (
            <div style={{ 
              background: 'linear-gradient(90deg, var(--primary) 0%, #3b82f6 100%)', 
              height: '3px', 
              marginBottom: '20px',
              borderRadius: '2px',
              overflow: 'hidden',
              position: 'relative'
            }}>
              <div style={{
                position: 'absolute',
                top: 0,
                left: '-100%',
                width: '100%',
                height: '100%',
                background: 'rgba(255,255,255,0.3)',
                animation: 'shimmer 1.5s infinite'
              }} />
            </div>
          )}

          {error && (
            <div className="card mb-20" style={{ borderLeft: '4px solid var(--red)' }}>
              <div className="card-body" style={{ padding: '12px 16px' }}>
                <div style={{ color: 'var(--red)', fontWeight: 600, fontSize: '14px' }}>⚠ Error loading some data</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>{error}</div>
              </div>
            </div>
          )}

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

          {/* Main Grid: Live Updates + Recent Activity */}
          <div className="two-col mb-20">
            {/* Live Updates Feed */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Recent Activity & Updates</div>
                  <div className="card-subtitle">Latest updates from school</div>
                </div>
                <span className="tag tag-blue">{recentUpdates.length} Updates</span>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {recentUpdates.length === 0 ? (
                  <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <Activity size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
                    <div>No recent activity</div>
                  </div>
                ) : (
                  recentUpdates.map((item, i) => {
                    const Icon = item.icon
                    return (
                      <div key={i} className="flex items-start gap-12" style={{ padding: '14px 20px', borderBottom: i < recentUpdates.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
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
                  })
                )}
              </div>
            </div>

            {/* Pending Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Pending Homework */}
              {pendingHomework.length > 0 && (
                <div className="card">
                  <div className="card-header" style={{ paddingTop: 12, paddingBottom: 12 }}>
                    <div className="card-title" style={{ fontSize: 14 }}>Pending Homework</div>
                    <span className="tag tag-orange">{pendingHomework.length} Tasks</span>
                  </div>
                  <div className="card-body" style={{ padding: '8px 0' }}>
                    {pendingHomework.slice(0, 3).map((hw, i) => {
                      const isOverdue = new Date(hw.dueDate) < new Date()
                      return (
                        <div key={i} className="flex items-center gap-12" style={{ padding: '10px 16px', borderBottom: i < pendingHomework.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
                          <div className="notif-dot" style={{ background: isOverdue ? 'var(--red)' : 'var(--orange)' }}></div>
                          <div className="flex-1 min-w-0">
                            <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{hw.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {hw.subject?.name} • Due: {new Date(hw.dueDate).toLocaleDateString()}
                            </div>
                          </div>
                          {isOverdue && <span className="tag tag-red" style={{ fontSize: 10 }}>Overdue</span>}
                        </div>
                      )
                    })}
                    {pendingHomework.length > 3 && (
                      <Link to="/parent/dashboard/homework">
                        <div style={{ padding: '10px 16px', textAlign: 'center', fontSize: '13px', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>
                          View all {pendingHomework.length} tasks →
                        </div>
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* Pending Fees */}
              {pendingFees.length > 0 && (
                <div className="card">
                  <div className="card-header" style={{ paddingTop: 12, paddingBottom: 12 }}>
                    <div className="card-title" style={{ fontSize: 14 }}>Pending Fees</div>
                    <span className="tag tag-red">₹{totalPendingFees.toLocaleString()}</span>
                  </div>
                  <div className="card-body" style={{ padding: '8px 0' }}>
                    {pendingFees.slice(0, 3).map((fee, i) => (
                      <div key={i} className="flex items-center gap-12" style={{ padding: '10px 16px', borderBottom: i < pendingFees.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
                        <div className="notif-dot" style={{ background: 'var(--red)' }}></div>
                        <div className="flex-1 min-w-0">
                          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                            ₹{parseFloat(fee.amount).toLocaleString()}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {fee.term} • Due: {new Date(fee.dueDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                    <Link to="/parent/dashboard/fee-payment">
                      <button className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center', margin: '8px 16px', width: 'calc(100% - 32px)' }}>
                        Pay Now
                      </button>
                    </Link>
                  </div>
                </div>
              )}

              {/* Recent Notices */}
              {notices.length > 0 && (
                <div className="card">
                  <div className="card-header" style={{ paddingTop: 12, paddingBottom: 12 }}>
                    <div className="card-title" style={{ fontSize: 14 }}>School Notices</div>
                    <span className="tag tag-blue">{notices.length}</span>
                  </div>
                  <div className="card-body" style={{ padding: '8px 0' }}>
                    {notices.slice(0, 2).map((notice, i) => (
                      <div key={i} className="flex items-start gap-12" style={{ padding: '10px 16px', borderBottom: i < 1 ? '1px solid var(--border-light)' : 'none' }}>
                        <Bell size={14} style={{ marginTop: 2, color: 'var(--primary)', flexShrink: 0 }} />
                        <div className="flex-1 min-w-0">
                          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{notice.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                            {notice.category} • {new Date(notice.publishDate).toLocaleDateString()}
                          </div>
                        </div>
                        {notice.priority === 'HIGH' && <span className="tag tag-red" style={{ fontSize: 10 }}>Important</span>}
                      </div>
                    ))}
                    {notices.length > 2 && (
                      <Link to="/parent/dashboard/notice-board">
                        <div style={{ padding: '10px 16px', textAlign: 'center', fontSize: '13px', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>
                          View all notices →
                        </div>
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Subject Performance */}
          {subjectPerformance.length > 0 && (
            <div className="card mb-20">
              <div className="card-header">
                <div>
                  <div className="card-title">Subject-Wise Performance</div>
                  <div className="card-subtitle">Based on {results.length} assessment(s)</div>
                </div>
                <Link to="/parent/dashboard/performance"><span className="tag tag-blue" style={{ cursor: 'pointer', fontSize: 10 }}>View All</span></Link>
              </div>
              <div className="card-body" style={{ padding: '14px 16px' }}>
                {subjectPerformance.map((s, i) => (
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
          )}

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
                  <Link to="/parent/dashboard/teacher-remarks" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <Star size={14} /> Remarks
                  </Link>
                  <Link to="/parent/dashboard/family-profile" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>
                    <Users size={14} /> Profile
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
