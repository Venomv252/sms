import React, { useState, useEffect } from 'react'
import { CheckCircle, XCircle, AlertCircle, Clock, Download, ChevronLeft, ChevronRight, Loader } from 'lucide-react'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'

export default function AttendanceTracker() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const { selectedStudentIds, children } = useSelectedStudents()
  const [attendance, setAttendance] = useState([])
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(false)

  const selectedChild = children.find(child => child.id === selectedStudentIds[0])

  useEffect(() => {
    if (selectedStudentIds.length > 0) {
      loadData()
    }
  }, [selectedStudentIds])

  const loadData = async () => {
    setLoading(true)
    try {
      const studentId = selectedStudentIds[0]
      const [attendanceRes, schedulesRes] = await Promise.all([
        apiGet('/attendance').catch(() => ({ data: [] })),
        apiGet('/schedules').catch(() => ({ data: [] }))
      ])
      
      setAttendance((attendanceRes.data || []).filter(a => a.studentId === studentId))
      setSchedules((schedulesRes.data || []).filter(s => 
        s.grade === selectedChild?.grade && s.section === selectedChild?.section
      ))
    } catch (err) {
      console.error('Error loading attendance:', err)
    } finally {
      setLoading(false)
    }
  }

  // Calculate stats
  const calculateStats = () => {
    if (attendance.length === 0) return {
      overall: 0,
      present: 0,
      total: 0,
      medical: 0,
      absent: 0,
      late: 0
    }
    
    const present = attendance.filter(a => a.status === 'PRESENT').length
    const medical = attendance.filter(a => a.status === 'MEDICAL' || a.status === 'EXCUSED').length
    const absent = attendance.filter(a => a.status === 'ABSENT').length
    const late = attendance.filter(a => a.status === 'LATE').length
    const total = attendance.length
    const overall = ((present / total) * 100).toFixed(1)
    
    return { overall, present, total, medical, absent, late }
  }

  // Generate calendar for current month
  const generateCalendar = () => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()
    
    const weeks = []
    let currentWeek = new Array(7).fill(null)
    let dayCounter = 1
    
    // Fill first week
    for (let i = startingDayOfWeek; i < 7 && dayCounter <= daysInMonth; i++) {
      currentWeek[i] = dayCounter++
    }
    weeks.push([...currentWeek])
    
    // Fill remaining weeks
    while (dayCounter <= daysInMonth) {
      currentWeek = new Array(7).fill(null)
      for (let i = 0; i < 7 && dayCounter <= daysInMonth; i++) {
        currentWeek[i] = dayCounter++
      }
      weeks.push([...currentWeek])
    }
    
    return weeks
  }

  // Get attendance status for a specific day
  const getAttendanceForDay = (day) => {
    if (!day) return null
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const record = attendance.find(a => a.date.startsWith(dateStr))
    return record?.status || null
  }

  // Get today's schedule
  const getTodaySchedule = () => {
    const today = new Date().getDay()
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    return schedules.filter(s => s.dayOfWeek === dayNames[today])
  }

  const getHeatColor = (status) => {
    const map = {
      'PRESENT': 'heatmap-present',
      'MEDICAL': 'heatmap-medical',
      'EXCUSED': 'heatmap-medical',
      'ABSENT': 'heatmap-absent',
      'LATE': 'heatmap-today'
    }
    return map[status] || 'heatmap-empty'
  }

  const stats = calculateStats()
  const calendarWeeks = generateCalendar()
  const todaySchedule = getTodaySchedule()
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  const changeMonth = (delta) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1))
  }

  if (!selectedChild) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
        <Clock size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
        <div style={{ fontSize: '18px', marginBottom: '8px' }}>No Student Selected</div>
        <div>Please select a student from the dropdown above.</div>
      </div>
    )
  }

  return (
    <div>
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

      <div className="breadcrumb mb-8">
        <a href="/parent/dashboard">Dashboard</a>
        <span>›</span>
        <span>Attendance Tracker</span>
      </div>

      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <h1 className="page-title">Student Attendance Tracker</h1>
          <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 6 }}>
            Attendance records for <strong>
              {selectedChild.user?.firstName} {selectedChild.user?.lastName}
            </strong> (Grade {selectedChild.grade}-{selectedChild.section}, Roll #{selectedChild.rollNumber})
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-5 mb-20">
        <div className="stat-card" style={{ borderTop: `3px solid var(--primary)` }}>
          <div className="stat-label" style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
            <CheckCircle size={13} style={{ color: 'var(--primary)' }} />
            OVERALL ATTENDANCE
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--primary)' }}>{stats.overall}%</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            {stats.present}/{stats.total} days
          </div>
        </div>

        <div className="stat-card" style={{ borderTop: `3px solid var(--primary)` }}>
          <div className="stat-label" style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
            <CheckCircle size={13} style={{ color: 'var(--primary)' }} />
            DAYS PRESENT
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--primary)' }}>{stats.present}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Attended classes
          </div>
        </div>

        <div className="stat-card" style={{ borderTop: `3px solid var(--orange)` }}>
          <div className="stat-label" style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
            <AlertCircle size={13} style={{ color: 'var(--orange)' }} />
            EXCUSED ABSENCES
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--orange)' }}>{stats.medical}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Medical/Excused
          </div>
        </div>

        <div className="stat-card" style={{ borderTop: `3px solid var(--red)` }}>
          <div className="stat-label" style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
            <XCircle size={13} style={{ color: 'var(--red)' }} />
            ABSENCES
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--red)' }}>{stats.absent}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Unexcused
          </div>
        </div>

        <div className="stat-card" style={{ borderTop: `3px solid #8b5cf6` }}>
          <div className="stat-label" style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock size={13} style={{ color: '#8b5cf6' }} />
            LATE ARRIVALS
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#8b5cf6' }}>{stats.late}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Late marks
          </div>
        </div>
      </div>

      <div className="two-col mb-20">
        {/* Heatmap Calendar */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Monthly Attendance Calendar</div>
              <div className="card-subtitle">View attendance by day</div>
            </div>
            <div className="flex items-center gap-10">
              <button className="btn btn-secondary btn-xs" onClick={() => changeMonth(-1)}>
                <ChevronLeft size={12} />
              </button>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>{monthName}</span>
              <button className="btn btn-secondary btn-xs" onClick={() => changeMonth(1)}>
                <ChevronRight size={12} />
              </button>
            </div>
          </div>
          <div className="card-body">
            {/* Legend */}
            <div className="flex gap-12 mb-16 flex-wrap">
              {[
                { color: 'heatmap-present', label: `Present (${stats.present})` },
                { color: 'heatmap-medical', label: `Excused (${stats.medical})` },
                { color: 'heatmap-absent', label: `Absent (${stats.absent})` },
                { color: 'heatmap-today', label: `Late (${stats.late})` },
              ].map((l, i) => (
                <div key={i} className="flex items-center gap-6">
                  <div className={`heatmap-cell ${l.color}`} style={{ width: 18, height: 18, minWidth: 18, minHeight: 18, fontSize: 0 }}></div>
                  <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{l.label}</span>
                </div>
              ))}
            </div>

            {/* Day headers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3, marginBottom: 4 }}>
              {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(d => (
                <div key={d} style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', padding: '2px 0' }}>{d}</div>
              ))}
            </div>

            {/* Calendar grid */}
            {calendarWeeks.map((week, wi) => (
              <div key={wi} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3, marginBottom: 3 }}>
                {week.map((day, di) => {
                  const status = getAttendanceForDay(day)
                  return (
                    <div
                      key={di}
                      className={`heatmap-cell ${status ? getHeatColor(status) : 'heatmap-empty'}`}
                      style={{ fontSize: 12 }}
                      title={day && status ? `${monthName.split(' ')[0]} ${day}: ${status}` : ''}
                    >
                      {day || ''}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Today's Schedule / Recent Attendance */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                {todaySchedule.length > 0 ? "Today's Schedule" : "Recent Attendance"}
              </div>
              <div className="card-subtitle">
                {todaySchedule.length > 0 
                  ? new Date().toLocaleDateString('en-US', { weekday: 'long' })
                  : "Last 10 days"}
              </div>
            </div>
          </div>
          <div className="card-body" style={{ padding: '12px 16px' }}>
            {todaySchedule.length > 0 ? (
              todaySchedule.map((s, i) => (
                <div key={i} className="flex items-center gap-12" style={{ padding: '10px 0', borderBottom: i < todaySchedule.length - 1 ? '1px solid var(--border-light)' : 'none' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--primary)', flexShrink: 0 }}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {s.subject?.name || 'Class'}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {s.startTime} - {s.endTime}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              attendance.slice(0, 10).map((a, i) => (
                <div key={i} style={{ padding: '8px 0', borderBottom: i < 9 ? '1px solid var(--border-light)' : 'none' }}>
                  <div className="flex items-center justify-between">
                    <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                      {new Date(a.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </div>
                    <span className={`tag ${
                      a.status === 'PRESENT' ? 'tag-green' : 
                      a.status === 'ABSENT' ? 'tag-red' : 
                      a.status === 'LATE' ? 'tag-orange' :
                      'tag-blue'
                    }`} style={{ fontSize: 10 }}>
                      {a.status}
                    </span>
                  </div>
                  {a.remarks && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {a.remarks}
                    </div>
                  )}
                </div>
              ))
            )}
            {attendance.length === 0 && todaySchedule.length === 0 && (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                <Clock size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
                <div>No data available</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
