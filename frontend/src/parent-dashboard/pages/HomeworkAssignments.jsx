import React, { useState, useEffect } from 'react'
import { Download, ExternalLink, CheckCircle, Clock, AlertCircle, BookOpen } from 'lucide-react'
import { useSchoolInfo } from '../../hooks/useSchoolInfo.js'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'

export default function HomeworkAssignments() {
  const { schoolName } = useSchoolInfo()
  const { selectedStudentIds, children } = useSelectedStudents()
  const [activeTab, setActiveTab] = useState('due-soon')
  const [homework, setHomework] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const selectedStudent = children.find(child => selectedStudentIds.includes(child.id))

  // Load homework data
  useEffect(() => {
    const loadHomework = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await apiGet('/homework')
        setHomework(response.data || [])
      } catch (err) {
        console.error('Error loading homework:', err)
        setError(err.message || 'Failed to load homework')
      } finally {
        setLoading(false)
      }
    }

    loadHomework()
  }, [])

  // Helper: Get submission status for a homework item
  const getSubmissionStatus = (hw) => {
    if (!hw.submissions || hw.submissions.length === 0) {
      return 'not-started'
    }
    const submission = hw.submissions[0]
    if (submission.status === 'EVALUATED') {
      return 'graded'
    }
    if (submission.status === 'LATE') {
      return 'late'
    }
    if (submission.status === 'SUBMITTED') {
      return 'submitted'
    }
    return 'not-started'
  }

  // Helper: Check if homework is due soon (within 2 days)
  const isDueSoon = (dueDate) => {
    const now = new Date()
    const due = new Date(dueDate)
    const diffHours = (due - now) / (1000 * 60 * 60)
    return diffHours <= 48 && diffHours > 0
  }

  // Helper: Check if homework is overdue
  const isOverdue = (dueDate) => {
    return new Date(dueDate) < new Date()
  }

  // Helper: Format due date
  const formatDueDate = (dueDate) => {
    const date = new Date(dueDate)
    const now = new Date()
    const diffHours = (date - now) / (1000 * 60 * 60)

    if (diffHours < 0) {
      return `Overdue since ${date.toLocaleDateString()}`
    }
    if (diffHours < 24) {
      return `Due Today, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    }
    if (diffHours < 48) {
      return `Due Tomorrow, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    }
    return `Due ${date.toLocaleDateString()}`
  }

  // Filter homework by tab
  const filterHomework = () => {
    switch (activeTab) {
      case 'due-soon':
        return homework.filter(hw => {
          const status = getSubmissionStatus(hw)
          return status === 'not-started' && isDueSoon(hw.dueDate)
        })
      case 'pending-review':
        return homework.filter(hw => {
          const status = getSubmissionStatus(hw)
          return status === 'submitted' || status === 'late'
        })
      case 'graded':
        return homework.filter(hw => getSubmissionStatus(hw) === 'graded')
      default:
        return homework
    }
  }

  const filteredHomework = filterHomework()

  // Calculate stats
  const totalSubmitted = homework.filter(hw => hw.submissions && hw.submissions.length > 0).length
  const totalHomework = homework.length
  const complianceRate = totalHomework > 0 ? ((totalSubmitted / totalHomework) * 100).toFixed(1) : 0
  
  const dueSoonCount = homework.filter(hw => {
    const status = getSubmissionStatus(hw)
    return status === 'not-started' && isDueSoon(hw.dueDate)
  }).length

  const pendingReviewCount = homework.filter(hw => {
    const status = getSubmissionStatus(hw)
    return status === 'submitted' || status === 'late'
  }).length

  const gradedCount = homework.filter(hw => getSubmissionStatus(hw) === 'graded').length

  // Calculate average score from graded homework
  const gradedHomework = homework.filter(hw => {
    const status = getSubmissionStatus(hw)
    return status === 'graded' && hw.submissions[0]?.marksObtained !== null
  })
  
  const averageScore = gradedHomework.length > 0
    ? (gradedHomework.reduce((sum, hw) => {
        const submission = hw.submissions[0]
        return sum + ((submission.marksObtained / hw.totalMarks) * 10)
      }, 0) / gradedHomework.length).toFixed(1)
    : 'N/A'

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Academics & Progress</a>
        <span>›</span>
        <span>Homework & Assignments</span>
      </div>
      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <h1 className="page-title">Coursework, Homework & Daily Submissions</h1>
          <p className="page-subtitle">
            Track daily homework tasks, project deadlines, submission statuses, and feedback for{' '}
            <strong>
              {selectedStudent 
                ? `${selectedStudent.name} (Grade ${selectedStudent.grade}–${selectedStudent.section})`
                : 'your child'
              }
            </strong>.
          </p>
        </div>
        <div className="flex gap-10">
          <button className="btn btn-secondary btn-sm">● Sync Google Classroom</button>
          <button className="btn btn-primary btn-sm"><Download size={14} /> Export Homework Digest (PDF)</button>
        </div>
      </div>

      {/* Top Stats */}
      <div className="grid grid-4 mb-20">
        <div className="stat-card" style={{ borderTop: '3px solid var(--primary)' }}>
          <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <CheckCircle size={13} style={{ color: 'var(--primary)' }} />SUBMISSION COMPLIANCE
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--primary)' }}>
            {loading ? '...' : `${complianceRate}%`}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {totalSubmitted} of {totalHomework} submitted
          </div>
          <div className="progress-bar">
            <div className="progress-fill green" style={{ width: `${complianceRate}%` }}></div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            {complianceRate >= 90 ? 'Excellent!' : complianceRate >= 70 ? 'Good' : 'Needs attention'}
          </div>
        </div>
        <div className="stat-card" style={{ borderTop: '3px solid var(--red)' }}>
          <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <AlertCircle size={13} style={{ color: 'var(--red)' }} />IMMEDIATE ATTENTION{' '}
            {dueSoonCount > 0 && <span className="tag tag-orange" style={{ fontSize: 9, marginLeft: 4 }}>Urgent</span>}
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, color: dueSoonCount > 0 ? 'var(--red)' : 'var(--primary)' }}>
            {loading ? '...' : `${dueSoonCount} Task${dueSoonCount !== 1 ? 's' : ''}`}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {dueSoonCount > 0 ? '⚠ Due within 48 hours' : '✓ All caught up!'}
          </div>
        </div>
        <div className="stat-card" style={{ borderTop: '3px solid #3b82f6' }}>
          <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <BookOpen size={13} style={{ color: '#3b82f6' }} />COURSEWORK QUALITY
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#3b82f6' }}>
            {loading ? '...' : averageScore}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>/10 Average</div>
          <div style={{ fontSize: 11.5, color: gradedCount > 0 ? '#22c55e' : 'var(--text-muted)', marginTop: 4 }}>
            {gradedCount > 0 ? `Based on ${gradedCount} graded assignments` : 'No graded work yet'}
          </div>
        </div>
        <div className="stat-card" style={{ borderTop: '3px solid var(--primary)' }}>
          <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock size={13} style={{ color: 'var(--primary)' }} />PENDING REVIEW{' '}
            {pendingReviewCount > 0 && <span className="tag tag-blue" style={{ fontSize: 9, marginLeft: 4 }}>Waiting</span>}
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--primary)' }}>
            {loading ? '...' : pendingReviewCount}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {pendingReviewCount > 0 ? 'Awaiting teacher evaluation' : 'No pending submissions'}
          </div>
        </div>
      </div>

      <div className="two-col mb-20">
        {/* Assignments Board */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Assignments Board</div>
            <div className="chip-tabs">
              {[
                { key: 'due-soon', label: `Due Soon (${dueSoonCount})` },
                { key: 'pending-review', label: `Pending Review (${pendingReviewCount})` },
                { key: 'graded', label: `Graded (${gradedCount})` }
              ].map(t => (
                <span 
                  key={t.key} 
                  className={`chip-tab ${activeTab === t.key ? 'active' : ''}`} 
                  onClick={() => setActiveTab(t.key)} 
                  style={{ fontSize: 11, cursor: 'pointer' }}
                >
                  {t.label}
                </span>
              ))}
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                Loading homework...
              </div>
            ) : error ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--red)' }}>
                Error: {error}
              </div>
            ) : filteredHomework.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                {activeTab === 'due-soon' && 'No homework due soon. Great job staying ahead!'}
                {activeTab === 'pending-review' && 'No submissions awaiting review.'}
                {activeTab === 'graded' && 'No graded homework yet.'}
              </div>
            ) : (
              filteredHomework.map((hw, i) => {
                const status = getSubmissionStatus(hw)
                const submission = hw.submissions && hw.submissions[0]
                const overdue = isOverdue(hw.dueDate) && status === 'not-started'
                
                // Determine card styling based on status
                let borderColor = 'var(--border)'
                let backgroundColor = 'var(--border-light)'
                let urgent = false

                if (overdue || status === 'late') {
                  borderColor = '#fecaca'
                  backgroundColor = '#fef2f2'
                  urgent = true
                } else if (isDueSoon(hw.dueDate) && status === 'not-started') {
                  borderColor = '#fed7aa'
                  backgroundColor = '#fff7ed'
                  urgent = true
                } else if (status === 'submitted') {
                  borderColor = '#bbf7d0'
                  backgroundColor = 'var(--primary-lighter)'
                } else if (status === 'graded') {
                  borderColor = '#bfdbfe'
                  backgroundColor = '#eff6ff'
                }

                return (
                  <div 
                    key={hw.id} 
                    style={{ 
                      border: `1.5px solid ${borderColor}`, 
                      borderRadius: 10, 
                      padding: 14, 
                      background: backgroundColor 
                    }}
                  >
                    <div className="flex items-center gap-8 mb-6">
                      {urgent && (
                        <span className={`tag ${overdue ? 'tag-red' : 'tag-orange'}`} style={{ fontSize: 10 }}>
                          {overdue ? '⚠ OVERDUE' : '⏱ ' + formatDueDate(hw.dueDate)}
                        </span>
                      )}
                      {status === 'submitted' && (
                        <span className="tag tag-blue" style={{ fontSize: 10 }}>
                          ● Submitted - Awaiting Review
                        </span>
                      )}
                      {status === 'graded' && (
                        <span className="tag tag-green" style={{ fontSize: 10 }}>
                          ✓ Graded
                        </span>
                      )}
                      {!urgent && status === 'not-started' && (
                        <span className="tag tag-gray" style={{ fontSize: 10 }}>
                          ● {formatDueDate(hw.dueDate)}
                        </span>
                      )}
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                        {hw.subject?.name || 'Subject'} • {hw.class?.name || `Grade ${hw.class?.grade}-${hw.class?.section}`}
                      </span>
                    </div>

                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                      {hw.title}
                    </div>
                    
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
                      {hw.description}
                    </div>

                    {/* Show submission info if exists */}
                    {submission && (
                      <div style={{ marginBottom: 10 }}>
                        {submission.marksObtained !== null && (
                          <div style={{ 
                            padding: '8px 10px', 
                            background: 'var(--white)', 
                            borderRadius: 6, 
                            marginBottom: 6,
                            border: '1px solid var(--border)'
                          }}>
                            <div className="flex items-center justify-between">
                              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Score</span>
                              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>
                                {submission.marksObtained}/{hw.totalMarks}
                              </span>
                            </div>
                            {submission.feedback && (
                              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, fontStyle: 'italic' }}>
                                "{submission.feedback}"
                              </div>
                            )}
                          </div>
                        )}
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          Submitted {new Date(submission.submittedAt).toLocaleDateString()}
                        </div>
                      </div>
                    )}

                    {/* Show total marks for non-graded homework */}
                    {!submission?.marksObtained && (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                        Total Marks: {hw.totalMarks}
                      </div>
                    )}

                    <div className="flex gap-8">
                      <button className="btn btn-secondary btn-xs">View Details</button>
                      {status === 'not-started' && (
                        <button className="btn btn-primary btn-xs">Remind Student</button>
                      )}
                      {status === 'graded' && submission?.fileUrl && (
                        <button className="btn btn-secondary btn-xs">
                          <ExternalLink size={12} /> View Submission
                        </button>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Quick Summary */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Homework Summary</div>
                <div className="card-subtitle">Quick overview of current homework status</div>
              </div>
            </div>
            <div className="card-body" style={{ padding: '14px 16px' }}>
              <div className="flex items-center justify-between" style={{ padding: '7px 0', borderBottom: '1px solid var(--border-light)' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Total Assignments:</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{loading ? '...' : totalHomework}</span>
              </div>
              <div className="flex items-center justify-between" style={{ padding: '7px 0', borderBottom: '1px solid var(--border-light)' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Submitted:</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>{loading ? '...' : totalSubmitted}</span>
              </div>
              <div className="flex items-center justify-between" style={{ padding: '7px 0', borderBottom: '1px solid var(--border-light)' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Due Soon:</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: dueSoonCount > 0 ? 'var(--red)' : 'var(--primary)' }}>
                  {loading ? '...' : dueSoonCount}
                </span>
              </div>
              <div className="flex items-center justify-between" style={{ padding: '7px 0' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Graded:</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>{loading ? '...' : gradedCount}</span>
              </div>
            </div>
          </div>

          {/* Recently Graded */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Recently Graded</div>
              {gradedCount > 3 && (
                <button className="btn btn-secondary btn-xs" onClick={() => setActiveTab('graded')}>
                  View All ({gradedCount})
                </button>
              )}
            </div>
            <div className="card-body" style={{ padding: '12px 16px' }}>
              {loading ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
              ) : gradedHomework.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                  No graded homework yet
                </div>
              ) : (
                gradedHomework.slice(0, 3).map((hw, i) => {
                  const submission = hw.submissions[0]
                  const percentage = ((submission.marksObtained / hw.totalMarks) * 100).toFixed(0)
                  
                  return (
                    <div 
                      key={hw.id} 
                      style={{ 
                        padding: '10px 0', 
                        borderBottom: i < Math.min(gradedHomework.length, 3) - 1 ? '1px solid var(--border-light)' : 'none' 
                      }}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                          {hw.subject?.name || 'SUBJECT'}
                        </span>
                        <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--primary)' }}>
                          {submission.marksObtained}/{hw.totalMarks}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                        {hw.title}
                      </div>
                      {submission.feedback && (
                        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: 4 }}>
                          "{submission.feedback}"
                        </div>
                      )}
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {hw.class?.name || `Grade ${hw.class?.grade}-${hw.class?.section}`} • {percentage}%
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div style={{ background: 'var(--primary-lighter)', border: '1px solid #bbf7d0', borderRadius: 12, padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--primary)' }}>Need Academic Support?</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Access {schoolName} resources and tutoring support</div>
        </div>
        <button className="btn btn-primary btn-sm">View Resources</button>
      </div>
    </div>
  )
}
