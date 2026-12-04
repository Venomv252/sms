import React, { useState, useEffect } from 'react'
import { Download, Search, Eye, ChevronLeft, ChevronRight, Phone, AlertTriangle, Bell } from 'lucide-react'
import { useSchoolInfo } from '../../hooks/useSchoolInfo.js'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'

export default function NoticeBoardCirculars() {
  const [activePage, setActivePage] = useState(1)
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  const { schoolName, schoolEmailDomain } = useSchoolInfo()
  const { selectedStudentIds, children } = useSelectedStudents()

  const selectedStudent = children.find(child => selectedStudentIds.includes(child.id))

  // Load notices data
  useEffect(() => {
    const loadNotices = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await apiGet('/notices')
        setNotices(response.data || [])
      } catch (err) {
        console.error('Error loading notices:', err)
        setError(err.message || 'Failed to load notices')
      } finally {
        setLoading(false)
      }
    }

    loadNotices()
  }, [])

  // Helper: Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const options = { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }
    return date.toLocaleDateString('en-US', options)
  }

  // Helper: Get priority color
  const getPriorityColor = (priority) => {
    switch (priority?.toUpperCase()) {
      case 'URGENT':
      case 'HIGH':
        return 'var(--red)'
      case 'NORMAL':
        return 'var(--primary)'
      case 'LOW':
        return '#9ca3af'
      default:
        return 'var(--primary)'
    }
  }

  // Helper: Get category badge color
  const getCategoryColor = (category) => {
    switch (category?.toLowerCase()) {
      case 'exam':
      case 'academic':
        return '#3b82f6'
      case 'general':
      case 'announcement':
        return 'var(--primary)'
      case 'event':
        return '#8b5cf6'
      case 'urgent':
      case 'important':
        return 'var(--red)'
      case 'health':
        return '#22c55e'
      default:
        return 'var(--primary)'
    }
  }

  // Filter notices by category and search
  const filteredNotices = notices.filter(notice => {
    const categoryMatch = activeCategory === 'all' || 
                          notice.category.toLowerCase() === activeCategory.toLowerCase()
    
    const searchMatch = searchQuery === '' ||
                       notice.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       notice.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       notice.category.toLowerCase().includes(searchQuery.toLowerCase())
    
    return categoryMatch && searchMatch
  })

  // Get unique categories
  const categories = ['all', ...new Set(notices.map(n => n.category.toLowerCase()))]
  
  // Calculate urgent notices count
  const urgentCount = notices.filter(n => 
    n.priority?.toUpperCase() === 'URGENT' || 
    n.priority?.toUpperCase() === 'HIGH'
  ).length

  // Pagination
  const itemsPerPage = 5
  const totalPages = Math.ceil(filteredNotices.length / itemsPerPage)
  const startIndex = (activePage - 1) * itemsPerPage
  const paginatedNotices = filteredNotices.slice(startIndex, startIndex + itemsPerPage)

  // Get parent names
  const getParentNames = () => {
    const user = JSON.parse(sessionStorage.getItem('sms_authenticated_user') || '{}')
    return user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}`
      : 'Guardian'
  }

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Communication & Feedback</a>
        <span>›</span>
        <span>Notices & Announcements</span>
      </div>
      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <h1 className="page-title">Official Notices & Announcements</h1>
          <p className="page-subtitle">
            Official school announcements, circulars, and important notifications for{' '}
            {selectedStudent 
              ? `${selectedStudent.name} (Grade ${selectedStudent.grade}-${selectedStudent.section})`
              : schoolName
            }
          </p>
        </div>
        <div className="flex gap-10">
          <button className="btn btn-secondary btn-sm">
            <Download size={14} /> Export Notices
          </button>
          {urgentCount > 0 && (
            <button className="btn btn-primary btn-sm">
              <Bell size={14} /> {urgentCount} Urgent Notice{urgentCount !== 1 ? 's' : ''}
            </button>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      {!loading && notices.length > 0 && (
        <div className="grid grid-4 mb-20">
          {[
            { label: 'TOTAL NOTICES', value: notices.length, sub: 'All active', color: 'var(--primary)' },
            { label: 'URGENT', value: urgentCount, sub: 'Needs attention', color: 'var(--red)' },
            { label: 'CATEGORIES', value: categories.length - 1, sub: 'Different types', color: '#3b82f6' },
            { label: 'THIS WEEK', value: notices.filter(n => {
              const date = new Date(n.publishDate)
              const weekAgo = new Date()
              weekAgo.setDate(weekAgo.getDate() - 7)
              return date >= weekAgo
            }).length, sub: 'Recent notices', color: '#22c55e' },
          ].map((s, i) => (
            <div key={i} className="stat-card" style={{ borderTop: `3px solid ${s.color}`, textAlign: 'center' }}>
              <div className="stat-label" style={{ justifyContent: 'center' }}>{s.label}</div>
              <div style={{ fontSize: 32, fontWeight: 900, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{s.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Student Ward Info */}
      {selectedStudent && (
        <div className="card mb-20" style={{ background: 'var(--border-light)' }}>
          <div className="card-body" style={{ padding: '14px 20px' }}>
            <div className="grid grid-3" style={{ gap: 20 }}>
              <div className="flex items-center gap-10">
                <div className="avatar avatar-sm" style={{ background: 'var(--primary)', fontSize: 12 }}>
                  {selectedStudent.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>STUDENT WARD</div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{selectedStudent.name}</div>
                </div>
              </div>
              <div className="flex items-center gap-10">
                <div style={{ fontSize: 20 }}>📚</div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>CLASS</div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    Grade {selectedStudent.grade}-{selectedStudent.section} 
                    {selectedStudent.rollNumber && ` (Roll ${selectedStudent.rollNumber})`}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-10">
                <div style={{ fontSize: 20 }}>👤</div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>GUARDIAN</div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{getParentNames()}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="two-col">
        {/* Notices List */}
        <div>
          {/* Category Tabs */}
          <div className="chip-tabs mb-14 scroll-x">
            {categories.map((cat, i) => {
              const count = cat === 'all' 
                ? notices.length 
                : notices.filter(n => n.category.toLowerCase() === cat).length
              
              return (
                <span 
                  key={i} 
                  className={`chip-tab ${activeCategory === cat ? 'active' : ''}`} 
                  style={{ fontSize: 12, whiteSpace: 'nowrap', cursor: 'pointer' }}
                  onClick={() => {
                    setActiveCategory(cat)
                    setActivePage(1)
                  }}
                >
                  {cat.charAt(0).toUpperCase() + cat.slice(1)} ({count})
                </span>
              )
            })}
          </div>

          {/* Search and Filters */}
          <div className="flex items-center gap-10 mb-16">
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                className="form-input" 
                style={{ paddingLeft: 32 }} 
                placeholder="Search notices by keyword, category..." 
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setActivePage(1)
                }}
              />
            </div>
          </div>

          {/* Notices */}
          {loading ? (
            <div className="card">
              <div className="card-body" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                Loading notices...
              </div>
            </div>
          ) : error ? (
            <div className="card">
              <div className="card-body" style={{ padding: 40, textAlign: 'center', color: 'var(--red)' }}>
                Error: {error}
              </div>
            </div>
          ) : filteredNotices.length === 0 ? (
            <div className="card">
              <div className="card-body" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                {searchQuery ? 'No notices found matching your search.' : 'No notices available.'}
              </div>
            </div>
          ) : (
            <>
              {paginatedNotices.map((notice, i) => {
                const priorityColor = getPriorityColor(notice.priority)
                const categoryColor = getCategoryColor(notice.category)
                const isUrgent = notice.priority?.toUpperCase() === 'URGENT' || 
                                notice.priority?.toUpperCase() === 'HIGH'

                return (
                  <div 
                    key={notice.id} 
                    className="card" 
                    style={{ 
                      marginBottom: 16, 
                      borderLeft: `4px solid ${priorityColor}`,
                      background: isUrgent ? 'var(--red-light)' : 'white'
                    }}
                  >
                    <div className="card-body" style={{ padding: '16px' }}>
                      <div className="flex items-center gap-8 mb-8 flex-wrap">
                        <span 
                          className="tag" 
                          style={{ 
                            fontSize: 10, 
                            background: categoryColor + '20',
                            color: categoryColor,
                            border: `1px solid ${categoryColor}40`
                          }}
                        >
                          {notice.category}
                        </span>
                        {isUrgent && (
                          <span className="tag tag-red" style={{ fontSize: 10 }}>
                            ⚠ {notice.priority?.toUpperCase()}
                          </span>
                        )}
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {formatDate(notice.publishDate)}
                        </span>
                        {notice.expiryDate && (
                          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            • Expires: {new Date(notice.expiryDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      
                      <div style={{ 
                        fontSize: 17, 
                        fontWeight: 800, 
                        color: 'var(--text-primary)', 
                        marginBottom: 8 
                      }}>
                        {notice.title}
                      </div>
                      
                      <div style={{ 
                        fontSize: 13.5, 
                        color: 'var(--text-secondary)', 
                        lineHeight: 1.6, 
                        marginBottom: 12,
                        whiteSpace: 'pre-wrap'
                      }}>
                        {notice.content}
                      </div>

                      <div className="flex items-center justify-between gap-12">
                        <div style={{ 
                          fontSize: 12, 
                          color: 'var(--text-muted)', 
                          flex: 1 
                        }}>
                          Posted by {schoolName}
                        </div>
                        <button className="btn btn-secondary btn-xs">
                          <Eye size={12} /> View Details
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}

              {/* Pagination */}
              {totalPages > 1 && (
                <>
                  <div className="flex items-center justify-center gap-8 mt-16">
                    <button 
                      className="btn btn-secondary btn-xs"
                      disabled={activePage === 1}
                      onClick={() => setActivePage(p => Math.max(1, p - 1))}
                    >
                      <ChevronLeft size={12} />
                    </button>
                    
                    {[...Array(totalPages)].map((_, i) => {
                      const page = i + 1
                      // Show first page, last page, current page, and pages around current
                      if (
                        page === 1 || 
                        page === totalPages || 
                        (page >= activePage - 1 && page <= activePage + 1)
                      ) {
                        return (
                          <button 
                            key={page} 
                            className={`btn ${activePage === page ? 'btn-primary' : 'btn-secondary'} btn-xs`} 
                            onClick={() => setActivePage(page)}
                          >
                            {page}
                          </button>
                        )
                      } else if (page === activePage - 2 || page === activePage + 2) {
                        return <span key={page} style={{ color: 'var(--text-muted)' }}>...</span>
                      }
                      return null
                    })}
                    
                    <button 
                      className="btn btn-secondary btn-xs"
                      disabled={activePage === totalPages}
                      onClick={() => setActivePage(p => Math.min(totalPages, p + 1))}
                    >
                      <ChevronRight size={12} />
                    </button>
                  </div>
                  <div style={{ textAlign: 'center', marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                    Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredNotices.length)} of {filteredNotices.length} notices
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Quick Actions */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Quick Actions</div>
            </div>
            <div className="card-body" style={{ padding: '12px 16px' }}>
              <button className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center', marginBottom: 8 }}>
                <Bell size={14} /> Set Notice Alerts
              </button>
              <button className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center', marginBottom: 8 }}>
                <Download size={14} /> Download Archive
              </button>
              <button className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center' }}>
                <Search size={14} /> Advanced Search
              </button>
            </div>
          </div>

          {/* Notice Categories */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Notice Categories</div>
            </div>
            <div className="card-body" style={{ padding: '12px 16px' }}>
              {categories.filter(c => c !== 'all').map((cat, i) => {
                const count = notices.filter(n => n.category.toLowerCase() === cat).length
                const color = getCategoryColor(cat)
                
                return (
                  <div 
                    key={i}
                    className="flex items-center justify-between"
                    style={{ 
                      padding: '8px 0', 
                      borderBottom: i < categories.length - 2 ? '1px solid var(--border-light)' : 'none',
                      cursor: 'pointer'
                    }}
                    onClick={() => {
                      setActiveCategory(cat)
                      setActivePage(1)
                    }}
                  >
                    <div className="flex items-center gap-8">
                      <div style={{ 
                        width: 8, 
                        height: 8, 
                        borderRadius: '50%', 
                        background: color 
                      }}></div>
                      <span style={{ fontSize: 13, fontWeight: 600, textTransform: 'capitalize' }}>
                        {cat}
                      </span>
                    </div>
                    <span style={{ 
                      fontSize: 12, 
                      fontWeight: 700, 
                      color: 'var(--primary)' 
                    }}>
                      {count}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* School Contact */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">School Contact</div>
            </div>
            <div className="card-body" style={{ padding: '14px 16px' }}>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
                For queries about notices or school communication:
              </div>
              <div style={{ padding: '8px 0', borderBottom: '1px solid var(--border-light)' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>EMAIL</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--blue)' }}>
                  contact{schoolEmailDomain}
                </div>
              </div>
              <div style={{ padding: '8px 0', paddingTop: 10 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>SCHOOL</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {schoolName}
                </div>
              </div>
            </div>
          </div>

          {/* Important Notice */}
          {urgentCount > 0 && (
            <div style={{ 
              background: 'var(--red-light)', 
              border: '2px solid var(--red)', 
              borderRadius: 10, 
              padding: '14px 16px' 
            }}>
              <div className="flex items-center gap-8 mb-8">
                <AlertTriangle size={16} style={{ color: 'var(--red)' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--red)' }}>
                  URGENT NOTICES
                </span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>
                You have {urgentCount} urgent notice{urgentCount !== 1 ? 's' : ''} requiring immediate attention.
              </div>
              <button 
                className="btn btn-primary btn-sm" 
                style={{ width: '100%', justifyContent: 'center', background: 'var(--red)' }}
                onClick={() => {
                  setActiveCategory('all')
                  setActivePage(1)
                }}
              >
                View Urgent Notices
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
