import React, { useState, useEffect } from 'react'
import { CheckCircle, Clock, AlertTriangle, Wifi, RefreshCw, Download, Send, Shield, Users, Calendar, Save } from 'lucide-react'
import { apiGet, apiPost } from '../../../api'

const statusColor = { 
  PRESENT: '#16a34a', 
  LATE: '#f59e0b', 
  MEDICAL: '#3b82f6', 
  ABSENT: '#dc2626',
  EXCUSED: '#8b5cf6'
}

const statusBadge = (status) => {
  const badges = {
    PRESENT: <span className="badge badge-green" style={{ padding: '4px 8px', fontSize: 11 }}>Present</span>,
    LATE: <span className="badge badge-yellow" style={{ padding: '4px 8px', fontSize: 11 }}>Late</span>,
    ABSENT: <span className="badge badge-red" style={{ padding: '4px 8px', fontSize: 11 }}>Absent</span>,
    MEDICAL: <span className="badge badge-blue" style={{ padding: '4px 8px', fontSize: 11 }}>Medical</span>,
    EXCUSED: <span className="badge" style={{ padding: '4px 8px', fontSize: 11, background: '#8b5cf6', color: 'white' }}>Excused</span>,
  }
  return badges[status] || <span className="badge badge-gray" style={{ padding: '4px 8px', fontSize: 11 }}>-</span>
}

export default function Attendance() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [classes, setClasses] = useState([])
  const [selectedClass, setSelectedClass] = useState(null)
  const [students, setStudents] = useState([])
  const [attendanceRecords, setAttendanceRecords] = useState({})
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [saving, setSaving] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [tab, setTab] = useState('all')
  const [substituteAssignments, setSubstituteAssignments] = useState([])

  // Load teacher's classes
  useEffect(() => {
    loadClasses()
  }, [])

  // Load substitute assignments when date changes
  useEffect(() => {
    loadSubstituteAssignments()
  }, [selectedDate])

  // Load students when class is selected
  useEffect(() => {
    if (selectedClass) {
      loadStudents()
      loadAttendance()
    }
  }, [selectedClass, selectedDate])

  const loadSubstituteAssignments = async () => {
    try {
      const params = new URLSearchParams({ date: selectedDate })
      const response = await apiGet(`/substitute-assignments?${params.toString()}`)
      setSubstituteAssignments(response.data?.assignments || [])
    } catch (err) {
      console.error('Failed to load substitute assignments:', err)
      // Don't show error to user, just log it
    }
  }

  const getSubstituteInfo = (classId) => {
    return substituteAssignments.find(assignment => assignment.class.id === classId)
  }

  const loadClasses = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // First, get teacher's own data
      const teacherResponse = await apiGet('/teachers/me')
      const teacher = teacherResponse.data
      
      if (!teacher) {
        setError('Teacher profile not found. Please contact administration.')
        return
      }
      
      // Then get the classes assigned to this teacher
      const classesResponse = await apiGet('/classes')
      const allClasses = classesResponse.data?.classes || []
      
      // Set the classes
      setClasses(allClasses)
      
      if (allClasses.length > 0) {
        setSelectedClass(allClasses[0])
      } else {
        setError('No classes assigned to you yet. Please contact administration.')
      }
    } catch (err) {
      console.error('Failed to load classes:', err)
      setError('Failed to load classes: ' + (err.message || 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      // Fetch students filtered by grade and section
      const params = new URLSearchParams({
        grade: selectedClass.grade,
        section: selectedClass.section,
        limit: '500'
      })
      const response = await apiGet(`/students?${params.toString()}`)
      
      // Handle both data structure formats
      const studentsData = response.data?.students || response.data || []
      setStudents(studentsData)
    } catch (err) {
      console.error('Failed to load students:', err)
      setError('Failed to load students: ' + (err.message || 'Unknown error'))
    }
  }

  const loadAttendance = async () => {
    try {
      const response = await apiGet('/attendance')
      const records = response.data || []
      
      // Create a map of studentId -> attendance record for selected date and class
      const recordMap = {}
      records.forEach(record => {
        const recordDate = new Date(record.date).toISOString().split('T')[0]
        if (recordDate === selectedDate && record.classId === selectedClass.id) {
          recordMap[record.studentId] = record
        }
      })
      setAttendanceRecords(recordMap)
    } catch (err) {
      console.error('Failed to load attendance:', err)
    }
  }

  const handleAttendanceChange = (studentId, status) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        studentId,
        classId: selectedClass.id,
        date: selectedDate,
        status,
      }
    }))
  }

  const markAllPresent = () => {
    const updated = {}
    students.forEach(student => {
      updated[student.id] = {
        ...(attendanceRecords[student.id] || {}),
        studentId: student.id,
        classId: selectedClass.id,
        date: selectedDate,
        status: 'PRESENT',
      }
    })
    setAttendanceRecords(updated)
  }

  const saveAttendance = async () => {
    try {
      setSaving(true)
      setError(null)
      
      // Save each attendance record
      const promises = Object.values(attendanceRecords).map(record =>
        apiPost('/attendance', {
          studentId: record.studentId,
          classId: record.classId,
          date: record.date,
          status: record.status,
          remarks: record.remarks || null
        })
      )
      
      await Promise.all(promises)
      setSuccessMessage('Attendance saved successfully!')
      setTimeout(() => setSuccessMessage(''), 3000)
      await loadAttendance()
    } catch (err) {
      setError('Failed to save attendance: ' + (err.message || 'Unknown error'))
    } finally {
      setSaving(false)
    }
  }

  const getStats = () => {
    const total = students.length
    const marked = Object.keys(attendanceRecords).length
    const present = Object.values(attendanceRecords).filter(r => r.status === 'PRESENT').length
    const late = Object.values(attendanceRecords).filter(r => r.status === 'LATE').length
    const absent = Object.values(attendanceRecords).filter(r => r.status === 'ABSENT').length
    const medical = Object.values(attendanceRecords).filter(r => r.status === 'MEDICAL').length
    const excused = Object.values(attendanceRecords).filter(r => r.status === 'EXCUSED').length
    
    return { total, marked, present, late, absent, medical, excused }
  }

  const stats = getStats()
  const attendanceRate = stats.total > 0 ? Math.round(((stats.present + stats.late) / stats.total) * 100) : 0
  const substituteInfo = selectedClass ? getSubstituteInfo(selectedClass.id) : null

  if (loading) {
    return (
      <>
        <section className='platform-page-intro'>
          <div>
            <h2>Attendance Management</h2>
            <p>Loading your classes...</p>
          </div>
        </section>

        {/* Skeleton KPI Cards */}
        <section className='superadmin-overview superadmin-kpis'>
          <article className='skeleton-loading'>
            <Users />
            <span>Total Classes</span>
            <strong className='skeleton-text'>--</strong>
            <small>Assigned to you</small>
          </article>

          <article className='skeleton-loading'>
            <Activity />
            <span>Students</span>
            <strong className='skeleton-text'>--</strong>
            <small>Total enrolled</small>
          </article>

          <article className='skeleton-loading'>
            <CheckCircle />
            <span>Attendance Today</span>
            <strong className='skeleton-text'>--</strong>
            <small>Marked classes</small>
          </article>

          <article className='skeleton-loading'>
            <Calendar />
            <span>This Month</span>
            <strong className='skeleton-text'>--</strong>
            <small>Average rate</small>
          </article>
        </section>

        {/* Skeleton Panel */}
        <section className='superadmin-panel skeleton-loading'>
          <div className='superadmin-section-title'>
            <div>
              <h2>
                <GraduationCap size={19} /> Loading Classes...
              </h2>
              <p>Please wait</p>
            </div>
          </div>
          <div className='skeleton-row'>
            <div className='skeleton-icon'></div>
            <div className='skeleton-content'>
              <div className='skeleton-line skeleton-line-title'></div>
              <div className='skeleton-line skeleton-line-subtitle'></div>
            </div>
          </div>
          <div className='skeleton-row'>
            <div className='skeleton-icon'></div>
            <div className='skeleton-content'>
              <div className='skeleton-line skeleton-line-title'></div>
              <div className='skeleton-line skeleton-line-subtitle'></div>
            </div>
          </div>
        </section>
      </>
    )
  }

  if (classes.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <Users size={48} style={{ color: '#94a3b8', margin: '0 auto 16px' }} />
        <h3 style={{ color: '#1e293b', marginBottom: 8 }}>No Classes Assigned</h3>
        <p style={{ color: '#64748b' }}>You don't have any classes assigned yet. Contact administration for assistance.</p>
      </div>
    )
  }

  return (
    <div>
      {/* Success Message */}
      {successMessage && (
        <div className="alert alert-success" style={{ marginBottom: 16 }}>
          <CheckCircle size={16} />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="alert alert-danger" style={{ marginBottom: 16 }}>
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Substitute Teacher Banner */}
      {substituteInfo && (
        <div style={{ 
          background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)',
          border: '2px solid #3b82f6',
          borderRadius: 8,
          padding: 16,
          marginBottom: 20,
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12
        }}>
          <div style={{ 
            background: '#3b82f6',
            borderRadius: 8,
            padding: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Shield size={24} style={{ color: 'white' }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ 
              fontSize: 15, 
              fontWeight: 700, 
              color: '#1e40af',
              marginBottom: 6,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}>
              <span>Substitute Teacher Assignment</span>
              <span style={{ 
                background: '#3b82f6',
                color: 'white',
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 600
              }}>
                ACTIVE
              </span>
            </div>
            <div style={{ fontSize: 14, color: '#1e40af', marginBottom: 8 }}>
              You are covering for <strong>{substituteInfo.class.originalTeacher.name}</strong> today
            </div>
            <div style={{ 
              display: 'grid',
              gap: 8,
              fontSize: 13,
              color: '#1e40af'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 600 }}>Reason:</span>
                <span>{substituteInfo.reason}</span>
              </div>
              {substituteInfo.notes && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <span style={{ fontWeight: 600, flexShrink: 0 }}>Notes:</span>
                  <span>{substituteInfo.notes}</span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 600 }}>Original Teacher Contact:</span>
                <span>{substituteInfo.class.originalTeacher.email}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="breadcrumb">
        <span>Teaching</span>
        <span className="breadcrumb-sep">›</span>
        <span className="breadcrumb-current">Attendance Management</span>
      </div>

      <div className="flex items-center justify-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Student Attendance</h1>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            {selectedClass && ` · ${selectedClass.name} (Grade ${selectedClass.grade}-${selectedClass.section})`}
          </div>
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-outline btn-sm" onClick={markAllPresent} disabled={!selectedClass}>
            <CheckCircle size={13} /> Mark All Present
          </button>
          <button className="btn btn-outline btn-sm" onClick={loadAttendance} disabled={!selectedClass}>
            <RefreshCw size={13} /> Refresh
          </button>
          <button 
            className="btn btn-primary btn-sm" 
            onClick={saveAttendance}
            disabled={saving || !selectedClass || Object.keys(attendanceRecords).length === 0}
          >
            {saving ? <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={13} />}
            {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
      </div>

      {/* Class and Date Selection */}
      <div className="card mb-4">
        <div className="card-header">
          <div className="card-title">Class & Date Selection</div>
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Select Class
            </label>
            <select
              value={selectedClass?.id || ''}
              onChange={(e) => {
                const cls = classes.find(c => c.id === e.target.value)
                setSelectedClass(cls)
              }}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                fontSize: 13
              }}
            >
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} - Grade {cls.grade}-{cls.section} ({cls.academicYear})
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                fontSize: 13
              }}
            />
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-sub">Enrolled</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Present</div>
          <div className="stat-value" style={{ color: '#16a34a' }}>{stats.present}</div>
          <div className="stat-sub">{stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0}%</div>
          <div className="progress-bar mt-1">
            <div className="progress-fill" style={{ width: `${stats.total > 0 ? (stats.present / stats.total) * 100 : 0}%`, background: '#16a34a' }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Late</div>
          <div className="stat-value" style={{ color: '#f59e0b' }}>{stats.late}</div>
          <div className="stat-sub">{stats.total > 0 ? Math.round((stats.late / stats.total) * 100) : 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Absent</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{stats.absent}</div>
          <div className="stat-sub">{stats.total > 0 ? Math.round((stats.absent / stats.total) * 100) : 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Medical</div>
          <div className="stat-value" style={{ color: '#3b82f6' }}>{stats.medical}</div>
          <div className="stat-sub">Leave</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Attendance Rate</div>
          <div className="stat-value" style={{ color: attendanceRate >= 90 ? '#16a34a' : '#f59e0b' }}>{attendanceRate}%</div>
          <div className="stat-sub">Present + Late</div>
        </div>
      </div>

      {/* Attendance Roster */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Users size={16} style={{ display: 'inline', marginRight: 6 }} />
            Student Attendance Roster
          </div>
          <span className="badge" style={{ background: stats.marked === stats.total ? '#16a34a' : '#f59e0b', color: 'white' }}>
            {stats.marked}/{stats.total} Marked
          </span>
        </div>
        
        {students.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center' }}>
            <Users size={48} style={{ color: '#94a3b8', margin: '0 auto 16px' }} />
            <p style={{ color: '#64748b' }}>No students found in this class</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 80 }}>Roll #</th>
                  <th>Student Name</th>
                  <th style={{ width: 120 }}>Grade</th>
                  <th style={{ width: 120 }}>Section</th>
                  <th style={{ width: 150 }}>Status</th>
                  <th style={{ minWidth: 180 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const record = attendanceRecords[student.id]
                  const currentStatus = record?.status
                  
                  return (
                    <tr key={student.id} style={{ 
                      background: currentStatus === 'ABSENT' ? '#fff5f5' : currentStatus === 'PRESENT' ? '#f0fdf4' : 'white' 
                    }}>
                      <td style={{ fontWeight: 700, fontSize: 12 }}>
                        {student.rollNumber}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="avatar" style={{
                            width: 32, 
                            height: 32, 
                            fontSize: 12,
                            background: currentStatus ? statusColor[currentStatus] : '#94a3b8',
                            color: 'white'
                          }}>
                            {student.user?.firstName?.[0] || student.name?.[0] || 'S'}{student.user?.lastName?.[0] || student.name?.split(' ')[1]?.[0] || ''}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>
                              {student.user ? `${student.user.firstName} ${student.user.lastName}` : student.name || 'Unknown'}
                            </div>
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>
                              {student.admissionNumber || 'N/A'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: 13 }}>{student.grade}</td>
                      <td style={{ fontSize: 13 }}>{student.section}</td>
                      <td>
                        {currentStatus ? statusBadge(currentStatus) : (
                          <span className="badge badge-gray" style={{ padding: '4px 8px', fontSize: 11 }}>Not Marked</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          <button
                            className={`btn btn-sm ${currentStatus === 'PRESENT' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleAttendanceChange(student.id, 'PRESENT')}
                            style={{ padding: '4px 10px', fontSize: 11 }}
                          >
                            Present
                          </button>
                          <button
                            className={`btn btn-sm ${currentStatus === 'LATE' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleAttendanceChange(student.id, 'LATE')}
                            style={{ padding: '4px 10px', fontSize: 11 }}
                          >
                            Late
                          </button>
                          <button
                            className={`btn btn-sm ${currentStatus === 'ABSENT' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleAttendanceChange(student.id, 'ABSENT')}
                            style={{ padding: '4px 10px', fontSize: 11 }}
                          >
                            Absent
                          </button>
                          <button
                            className={`btn btn-sm ${currentStatus === 'MEDICAL' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleAttendanceChange(student.id, 'MEDICAL')}
                            style={{ padding: '4px 10px', fontSize: 11 }}
                          >
                            Medical
                          </button>
                          <button
                            className={`btn btn-sm ${currentStatus === 'EXCUSED' ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => handleAttendanceChange(student.id, 'EXCUSED')}
                            style={{ padding: '4px 10px', fontSize: 11 }}
                          >
                            Excused
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Tips */}
      <div className="card mt-4" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={16} style={{ color: '#16a34a' }} />
            <div className="card-title">Quick Tips</div>
          </div>
        </div>
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <CheckCircle size={16} style={{ color: '#16a34a', flexShrink: 0, marginTop: 2 }} />
            <span style={{ fontSize: 13, color: '#374151' }}>
              <strong>Present:</strong> Student attended the class on time
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <Clock size={16} style={{ color: '#f59e0b', flexShrink: 0, marginTop: 2 }} />
            <span style={{ fontSize: 13, color: '#374151' }}>
              <strong>Late:</strong> Student arrived after class started
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <AlertTriangle size={16} style={{ color: '#dc2626', flexShrink: 0, marginTop: 2 }} />
            <span style={{ fontSize: 13, color: '#374151' }}>
              <strong>Absent:</strong> Student did not attend without prior notification
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <Shield size={16} style={{ color: '#3b82f6', flexShrink: 0, marginTop: 2 }} />
            <span style={{ fontSize: 13, color: '#374151' }}>
              <strong>Medical:</strong> Student on medical leave with documentation
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <CheckCircle size={16} style={{ color: '#8b5cf6', flexShrink: 0, marginTop: 2 }} />
            <span style={{ fontSize: 13, color: '#374151' }}>
              <strong>Excused:</strong> Pre-approved absence for valid reason
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
