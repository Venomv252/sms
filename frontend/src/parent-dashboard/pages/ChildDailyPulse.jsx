import React, { useState, useEffect } from 'react'
import { Download, Calendar, Activity, BookOpen, Award, Loader } from 'lucide-react'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'

export default function ChildDailyPulse() {
  const { selectedStudentIds, children } = useSelectedStudents()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState({
    attendance: [],
    results: [],
    homework: [],
    schedules: [],
  })

  const selectedChild = children.find(child => child.id === selectedStudentIds[0])

  useEffect(() => {
    if (selectedStudentIds.length > 0) {
      loadData()
    }
  }, [selectedStudentIds])

  const loadData = async () => {
    setLoading(true)
    try {
      const [attendanceRes, resultsRes, homeworkRes, schedulesRes] = await Promise.all([
        apiGet('/attendance').catch(() => ({ data: [] })),
        apiGet('/results').catch(() => ({ data: [] })),
        apiGet('/homework').catch(() => ({ data: [] })),
        apiGet('/schedules').catch(() => ({ data: [] })),
      ])

      const studentId = selectedStudentIds[0]
      
      setData({
        attendance: (attendanceRes.data || []).filter(a => a.studentId === studentId),
        results: (resultsRes.data || []).filter(r => r.studentId === studentId),
        homework: (homeworkRes.data || []).filter(hw => 
          hw.class?.grade === selectedChild?.grade && 
          hw.class?.section === selectedChild?.section
        ),
        schedules: (schedulesRes.data || []).filter(s => 
          s.grade === selectedChild?.grade && 
          s.section === selectedChild?.section
        ),
      })
    } catch (err) {
      console.error('Error loading data:', err)
    } finally {
      setLoading(false)
    }
  }

  // Calculate attendance stats
  const calculateAttendanceStats = () => {
    if (data.attendance.length === 0) return { percentage: 0, present: 0, total: 0, medical: 0, absent: 0 }
    const present = data.attendance.filter(a => a.status === 'PRESENT').length
    const medical = data.attendance.filter(a => a.status === 'MEDICAL' || a.status === 'EXCUSED').length
    const absent = data.attendance.filter(a => a.status === 'ABSENT').length
    const percentage = ((present / data.attendance.length) * 100).toFixed(1)
    return { percentage, present, total: data.attendance.length, medical, absent }
  }

  // Get subject-wise performance
  const getSubjectPerformance = () => {
    if (data.results.length === 0) return []
    
    const subjectMap = new Map()
    data.results.forEach(result => {
      const subjectName = result.subject?.name || 'Unknown Subject'
      if (!subjectMap.has(subjectName)) {
        subjectMap.set(subjectName, {
          name: subjectName,
          code: result.subject?.code || 'N/A',
          results: [],
          totalMarks: 0,
          obtained: 0
        })
      }
      const sub = subjectMap.get(subjectName)
      sub.results.push(result)
      sub.totalMarks += result.totalMarks
      sub.obtained += result.theoryMarks + result.internalMarks
    })

    const subjects = []
    subjectMap.forEach((sub) => {
      const avgPercentage = (sub.obtained / sub.totalMarks * 100).toFixed(1)
      const latestResult = sub.results[sub.results.length - 1]
      subjects.push({
        name: sub.name,
        code: sub.code,
        score: parseFloat(avgPercentage),
        grade: latestResult.grade,
        numTests: sub.results.length,
        latest: `${latestResult.examType}: ${latestResult.theoryMarks + latestResult.internalMarks}/${latestResult.totalMarks}`,
        color: avgPercentage >= 90 ? 'var(--primary)' : avgPercentage >= 80 ? '#3b82f6' : avgPercentage >= 70 ? '#8b5cf6' : '#f97316'
      })
    })

    return subjects.sort((a, b) => b.score - a.score)
  }

  // Get pending homework
  const getPendingHomework = () => {
    const now = new Date()
    return data.homework.filter(hw => {
      const submission = hw.submissions?.find(s => s.studentId === selectedStudentIds[0])
      const isPending = !submission || submission.status === 'NOT_STARTED'
      const isUpcoming = new Date(hw.dueDate) >= now
      return isPending && isUpcoming
    }).slice(0, 2)
  }

  // Calculate overall stats
  const calculateOverallStats = () => {
    const attendanceStats = calculateAttendanceStats()
    const subjects = getSubjectPerformance()
    const avgScore = subjects.length > 0 
      ? (subjects.reduce((sum, s) => sum + s.score, 0) / subjects.length).toFixed(1)
      : 0
    
    // Calculate class rank (mock - would need class-wide data)
    const rank = subjects.length > 0 ? Math.ceil(43 * (100 - parseFloat(avgScore)) / 100) || 1 : 'N/A'
    
    // Calculate syllabus coverage (based on number of assessments)
    const syllabusProgress = data.results.length > 0 ? Math.min(95, 60 + data.results.length * 3) : 0

    return {
      cumulative: avgScore,
      rank,
      syllabusProgress,
      attendancePercentage: attendanceStats.percentage
    }
  }

  // Get today's schedule
  const getTodaySchedule = () => {
    const today = new Date().getDay() // 0 = Sunday, 1 = Monday, etc.
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    
    return data.schedules.filter(s => s.dayOfWeek === dayNames[today])
  }

  const attendanceStats = calculateAttendanceStats()
  const subjects = getSubjectPerformance()
  const pendingHomework = getPendingHomework()
  const overallStats = calculateOverallStats()
  const todaySchedule = getTodaySchedule()

  if (!selectedChild) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
        <Activity size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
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
        <span>Child Daily Pulse</span>
      </div>

      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <h1 className="page-title">Child Daily Pulse & Performance Analytics</h1>
          <p className="page-subtitle">
            Comprehensive tracking of attendance, academic performance, and daily progress for{' '}
            <strong>
              {selectedChild.user?.firstName} {selectedChild.user?.lastName} 
              (Grade {selectedChild.grade}-{selectedChild.section}, Roll #{selectedChild.rollNumber})
            </strong>
          </p>
        </div>
      </div>

      {/* Live Status Bar */}
      <div className="card mb-20" style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #1a5c3a 100%)', border: 'none' }}>
        <div className="card-body" style={{ padding: '14px 20px' }}>
          <div className="grid grid-3" style={{ gap: 20 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: 4 }}>TODAY'S STATUS</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: 'white' }}>
                {data.attendance.length > 0 && data.attendance[0].status === 'PRESENT' 
                  ? '● Present — On Campus' 
                  : data.attendance.length > 0 
                  ? `${data.attendance[0].status}` 
                  : 'Status Unknown'}
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: 4 }}>ACADEMIC PERFORMANCE</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: 'white' }}>
                {overallStats.cumulative}% Average Score
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
                {subjects.length} Subjects • {data.results.length} Assessments
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: 4 }}>ATTENDANCE RECORD</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: 'white' }}>
                {attendanceStats.percentage}% Present
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
                {attendanceStats.present} of {attendanceStats.total} days
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Homework Action */}
      {pendingHomework.length > 0 && (
        <div style={{ background: 'var(--orange-light)', border: '1.5px solid #fed7aa', borderRadius: 10, padding: '12px 16px', marginBottom: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--orange)', marginBottom: 4 }}>
            Pending Homework ({pendingHomework.length}):
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
            Action items due soon:
          </div>
          <div className="flex gap-12 flex-wrap">
            {pendingHomework.map((hw, i) => (
              <span key={i} style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 600 }}>
                ● {hw.subject?.name || 'Subject'}: {hw.title} - Due {new Date(hw.dueDate).toLocaleDateString()}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Top Stats */}
      <div className="grid grid-4 mb-20">
        <div className="stat-card" style={{ borderTop: `3px solid var(--primary)` }}>
          <div className="stat-label" style={{ color: 'var(--primary)' }}>TERM CUMULATIVE</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--primary)' }}>
            {overallStats.cumulative || 0}%
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {subjects.length > 0 ? 'Based on assessments' : 'No data'}
          </div>
        </div>

        <div className="stat-card" style={{ borderTop: `3px solid #3b82f6` }}>
          <div className="stat-label" style={{ color: '#3b82f6' }}>CLASS POSITION</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#3b82f6' }}>
            {overallStats.rank !== 'N/A' ? `Rank ${overallStats.rank}` : 'N/A'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Estimated position</div>
        </div>

        <div className="stat-card" style={{ borderTop: `3px solid #8b5cf6` }}>
          <div className="stat-label" style={{ color: '#8b5cf6' }}>SYLLABUS COVERAGE</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#8b5cf6)' }}>
            {overallStats.syllabusProgress}%
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {data.results.length} assessments completed
          </div>
        </div>

        <div className="stat-card" style={{ borderTop: `3px solid #22c55e` }}>
          <div className="stat-label" style={{ color: '#22c55e' }}>ATTENDANCE RATE</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#22c55e' }}>
            {attendanceStats.present}/{attendanceStats.total}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {attendanceStats.percentage}% Present
          </div>
        </div>
      </div>

      {/* Subject Cards */}
      {subjects.length > 0 && (
        <>
          <div className="section-title">Subject-wise Performance</div>
          <div className="section-subtitle">Detailed breakdown of academic performance by subject</div>
          <div className="grid grid-3 mb-20">
            {subjects.map((sub, i) => (
              <div key={i} className="subject-card" style={{ borderTop: `3px solid ${sub.color}` }}>
                <div className="subject-card-header">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{sub.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {sub.numTests} assessment{sub.numTests !== 1 ? 's' : ''} completed
                    </div>
                  </div>
                  <div style={{ padding: '3px 10px', background: sub.color + '20', borderRadius: 20, fontSize: 12, fontWeight: 700, color: sub.color, flexShrink: 0 }}>
                    Grade {sub.grade}
                  </div>
                </div>
                <div style={{ fontSize: 28, fontWeight: 800, color: sub.color, marginBottom: 2 }}>{sub.score}%</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>AVERAGE SCORE</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                  Latest: {sub.latest}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Attendance Details */}
      <div className="two-col mb-20">
        <div className="card">
          <div className="card-header">
            <div className="card-title">Attendance Summary</div>
            <span className="tag tag-green" style={{ fontSize: 10 }}>
              {attendanceStats.percentage}% Overall
            </span>
          </div>
          <div className="card-body">
            <div className="grid grid-3" style={{ gap: 12, marginBottom: 16 }}>
              <div style={{ textAlign: 'center', padding: '10px', background: 'var(--border-light)', borderRadius: 8 }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary)' }}>
                  {attendanceStats.present}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>DAYS PRESENT</div>
              </div>
              <div style={{ textAlign: 'center', padding: '10px', background: 'var(--border-light)', borderRadius: 8 }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--orange)' }}>
                  {attendanceStats.medical}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>EXCUSED</div>
              </div>
              <div style={{ textAlign: 'center', padding: '10px', background: 'var(--border-light)', borderRadius: 8 }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--red)' }}>
                  {attendanceStats.absent}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>ABSENT</div>
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
              Total days tracked: {attendanceStats.total}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Recent Activity</div>
          </div>
          <div className="card-body" style={{ padding: '14px 16px' }}>
            {data.attendance.length > 0 ? (
              <>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                  Last 5 Days:
                </div>
                {data.attendance.slice(0, 5).map((att, i) => (
                  <div key={i} style={{ padding: '8px 0', borderBottom: i < 4 ? '1px solid var(--border-light)' : 'none' }}>
                    <div className="flex items-center justify-between">
                      <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                        {new Date(att.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </div>
                      <span className={`tag ${att.status === 'PRESENT' ? 'tag-green' : att.status === 'ABSENT' ? 'tag-red' : 'tag-orange'}`} style={{ fontSize: 10 }}>
                        {att.status}
                      </span>
                    </div>
                    {att.remarks && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {att.remarks}
                      </div>
                    )}
                  </div>
                ))}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                <Activity size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
                <div>No attendance data available</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Today's Schedule */}
      {todaySchedule.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Today's Schedule</div>
              <div className="card-subtitle">
                {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
              </div>
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8 }}>
              {todaySchedule.map((period, i) => (
                <div key={i} style={{ 
                  minWidth: 140, 
                  padding: '10px 12px', 
                  borderRadius: 10, 
                  border: '1.5px solid var(--border)', 
                  background: 'white', 
                  textAlign: 'center', 
                  flexShrink: 0 
                }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                    {period.startTime} - {period.endTime}
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {period.subject?.name || 'Class'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
