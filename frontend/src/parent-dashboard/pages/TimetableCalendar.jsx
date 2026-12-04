import React, { useState, useEffect } from 'react'
import { Download, ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import { useSchoolInfo } from '../../hooks/useSchoolInfo.js'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'

const daysOfWeek = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
const dayLabels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

// Get current day index (0-6)
const getCurrentDayIndex = () => {
  const today = new Date().getDay() // 0 = Sunday, 1 = Monday, etc.
  return today === 0 ? 6 : today - 1 // Convert to our format: 0 = Monday, 6 = Sunday
}

export default function TimetableCalendar() {
  const { schoolEmailDomain, schoolName } = useSchoolInfo()
  const { selectedStudentIds, children } = useSelectedStudents()
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeDay, setActiveDay] = useState(getCurrentDayIndex())

  const selectedStudent = children.find(child => selectedStudentIds.includes(child.id))

  // Load schedules data
  useEffect(() => {
    const loadSchedules = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await apiGet('/schedules')
        setSchedules(response.data || [])
      } catch (err) {
        console.error('Error loading schedules:', err)
        setError(err.message || 'Failed to load schedules')
      } finally {
        setLoading(false)
      }
    }

    loadSchedules()
  }, [])

  // Group schedules by day of week
  const schedulesByDay = schedules.reduce((acc, schedule) => {
    const day = schedule.dayOfWeek
    if (!acc[day]) {
      acc[day] = []
    }
    acc[day].push(schedule)
    return acc
  }, {})

  // Sort schedules by period for each day
  Object.keys(schedulesByDay).forEach(day => {
    schedulesByDay[day].sort((a, b) => a.period - b.period)
  })

  // Get schedules for active day
  const activeDaySchedules = schedulesByDay[daysOfWeek[activeDay]] || []

  // Helper: Format time from "HH:mm" to "HH:mm AM/PM"
  const formatTime = (time) => {
    if (!time) return ''
    const [hours, minutes] = time.split(':')
    const hour = parseInt(hours)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour
    return `${displayHour}:${minutes} ${ampm}`
  }

  // Helper: Get teacher name
  const getTeacherName = (schedule) => {
    if (!schedule.class?.teacher?.user) return 'Teacher'
    const { firstName, lastName } = schedule.class.teacher.user
    return `${firstName} ${lastName}`
  }

  // Helper: Get subject color (hash-based)
  const getSubjectColor = (subjectName) => {
    const colors = [
      'var(--primary)',
      '#3b82f6',
      '#8b5cf6',
      '#ec4899',
      '#f97316',
      '#22c55e',
      '#6366f1'
    ]
    if (!subjectName) return colors[0]
    const hash = subjectName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    return colors[hash % colors.length]
  }

  // Calculate statistics
  const totalPeriods = schedules.length
  const uniqueSubjects = [...new Set(schedules.map(s => s.class?.subject?.id))].length
  const uniqueDays = [...new Set(schedules.map(s => s.dayOfWeek))].length

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Academics & Progress</a>
        <span>›</span>
        <span>Timetable & Academic Calendar</span>
      </div>
      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <h1 className="page-title">Academic Schedule & Calendar</h1>
          <p className="page-subtitle">
            {selectedStudent 
              ? `Class ${selectedStudent.grade}-${selectedStudent.section} Timetable for ${selectedStudent.name}`
              : 'Class Schedule and Academic Calendar'
            }
          </p>
        </div>
        <div className="flex gap-10">
          <button className="btn btn-secondary btn-sm"><Calendar size={14} /> Sync iCal / Google</button>
          <button className="btn btn-primary btn-sm"><Download size={14} /> Download PDF</button>
        </div>
      </div>

      {/* Quick Stats */}
      {!loading && schedules.length > 0 && (
        <div className="grid grid-4 mb-20">
          {[
            { label: 'TOTAL PERIODS', value: totalPeriods, sub: 'Per week', color: 'var(--primary)' },
            { label: 'SUBJECTS', value: uniqueSubjects, sub: 'Different subjects', color: '#3b82f6' },
            { label: 'SCHOOL DAYS', value: uniqueDays, sub: 'Days per week', color: '#22c55e' },
            { label: 'TODAY', value: dayLabels[activeDay], sub: getCurrentDayIndex() === activeDay ? 'Current day' : 'Selected', color: '#8b5cf6' },
          ].map((s, i) => (
            <div key={i} className="stat-card" style={{ borderTop: `3px solid ${s.color}`, textAlign: 'center' }}>
              <div className="stat-label" style={{ justifyContent: 'center' }}>{s.label}</div>
              <div style={{ fontSize: 32, fontWeight: 900, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{s.sub}</div>
            </div>
          ))}
        </div>
      )}

      <div className="two-col mb-20">
        {/* Weekly Interactive Timetable */}
        <div className="card">
          <div className="card-header">
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>CLASS SCHEDULE</div>
              <div className="card-title">Weekly Interactive Timetable</div>
              <div className="card-subtitle">
                {selectedStudent 
                  ? `${selectedStudent.name} • Class ${selectedStudent.grade}-${selectedStudent.section}`
                  : 'Student Schedule'
                }
              </div>
            </div>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {/* Day selector tabs */}
            <div className="scroll-x" style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 6 }}>
              {dayLabels.map((d, i) => {
                const hasSchedule = schedulesByDay[daysOfWeek[i]]?.length > 0
                return (
                  <button 
                    key={i} 
                    className={`chip-tab ${activeDay === i ? 'active' : ''}`} 
                    onClick={() => setActiveDay(i)} 
                    style={{ 
                      fontSize: 12, 
                      whiteSpace: 'nowrap',
                      opacity: !loading && !hasSchedule ? 0.5 : 1
                    }}
                  >
                    {d} {i === getCurrentDayIndex() ? '(Today)' : ''}
                  </button>
                )
              })}
            </div>

            <div style={{ padding: '12px 16px' }}>
              {loading ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading timetable...
                </div>
              ) : error ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--red)' }}>
                  Error: {error}
                </div>
              ) : activeDaySchedules.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                  No classes scheduled for {dayLabels[activeDay]}
                </div>
              ) : (
                activeDaySchedules.map((schedule, i) => {
                  const subjectName = schedule.class?.subject?.name || 'Subject'
                  const subjectCode = schedule.class?.subject?.code
                  const teacherName = getTeacherName(schedule)
                  const color = getSubjectColor(subjectName)
                  const className = schedule.class?.name || `Grade ${schedule.class?.grade}-${schedule.class?.section}`
                  
                  return (
                    <div 
                      key={schedule.id} 
                      style={{ 
                        display: 'flex', 
                        gap: 12, 
                        padding: '10px 0', 
                        borderBottom: i < activeDaySchedules.length - 1 ? '1px solid var(--border-light)' : 'none',
                        alignItems: 'flex-start' 
                      }}
                    >
                      <div style={{ 
                        width: 32, 
                        height: 32, 
                        borderRadius: '50%', 
                        background: color + '20', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        fontSize: 11, 
                        fontWeight: 700, 
                        color: color, 
                        flexShrink: 0, 
                        marginTop: 2 
                      }}>
                        P{schedule.period}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="flex items-center gap-8 mb-2">
                          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                            {subjectName}
                          </div>
                          {subjectCode && (
                            <span className="tag tag-gray" style={{ fontSize: 10 }}>
                              {subjectCode}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {teacherName} • {className}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: color }}>
                          {formatTime(schedule.startTime)}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {schedule.room || 'No room'}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                          {schedule.endTime && `${formatTime(schedule.endTime)}`}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {!loading && activeDaySchedules.length > 0 && (
              <div style={{ padding: '10px 16px', background: 'var(--border-light)', margin: '10px 16px', borderRadius: 8, fontSize: 12, color: 'var(--text-muted)' }}>
                📚 Daily Note: Ensure all required materials are ready before class. Check homework assignments on the Homework page.
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Week Overview */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Week Overview</div>
                <div className="card-subtitle">Classes by day</div>
              </div>
            </div>
            <div className="card-body" style={{ padding: '12px 16px' }}>
              {loading ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
              ) : (
                dayLabels.map((day, i) => {
                  const daySchedules = schedulesByDay[daysOfWeek[i]] || []
                  const isToday = i === getCurrentDayIndex()
                  
                  return (
                    <div 
                      key={i} 
                      className="flex items-center gap-10" 
                      style={{ 
                        padding: '7px 0', 
                        borderBottom: i < dayLabels.length - 1 ? '1px solid var(--border-light)' : 'none',
                        background: isToday ? 'var(--primary-lighter)' : 'transparent',
                        marginLeft: -8,
                        marginRight: -8,
                        paddingLeft: 8,
                        paddingRight: 8,
                        borderRadius: 4
                      }}
                    >
                      <div style={{ 
                        width: 8, 
                        height: 8, 
                        borderRadius: '50%', 
                        background: daySchedules.length > 0 ? 'var(--primary)' : 'var(--border)',
                        flexShrink: 0 
                      }}></div>
                      <div className="flex-1">
                        <div style={{ 
                          fontSize: 13, 
                          fontWeight: isToday ? 700 : 600, 
                          color: 'var(--text-primary)' 
                        }}>
                          {day} {isToday && '(Today)'}
                        </div>
                      </div>
                      <div style={{ 
                        fontSize: 12, 
                        color: 'var(--text-muted)', 
                        fontWeight: 500, 
                        whiteSpace: 'nowrap' 
                      }}>
                        {daySchedules.length} {daySchedules.length === 1 ? 'period' : 'periods'}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Subject List */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Your Subjects</div>
            </div>
            <div className="card-body" style={{ padding: '12px 16px' }}>
              {loading ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
              ) : (
                [...new Set(schedules.map(s => s.class?.subject?.id))]
                  .map(subjectId => {
                    const schedule = schedules.find(s => s.class?.subject?.id === subjectId)
                    const subject = schedule?.class?.subject
                    const teacher = getTeacherName(schedule)
                    const color = getSubjectColor(subject?.name)
                    
                    if (!subject) return null
                    
                    return (
                      <div 
                        key={subjectId} 
                        style={{ 
                          marginBottom: 12, 
                          paddingBottom: 12, 
                          borderBottom: '1px solid var(--border-light)' 
                        }}
                      >
                        <div className="flex items-center gap-8 mb-2">
                          <div style={{ 
                            width: 10, 
                            height: 10, 
                            borderRadius: '50%', 
                            background: color,
                            flexShrink: 0
                          }}></div>
                          <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)' }}>
                            {subject.name}
                          </div>
                          {subject.code && (
                            <span className="tag tag-gray" style={{ fontSize: 9 }}>
                              {subject.code}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 18 }}>
                          {teacher}
                        </div>
                      </div>
                    )
                  })
                  .filter(Boolean)
              )}
            </div>
          </div>

          {/* School Contact */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">School Contact</div>
            </div>
            <div className="card-body" style={{ padding: '14px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
              <div style={{ marginBottom: 8 }}>
                <strong>{schoolName}</strong>
              </div>
              <div>
                Email: contact{schoolEmailDomain}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
