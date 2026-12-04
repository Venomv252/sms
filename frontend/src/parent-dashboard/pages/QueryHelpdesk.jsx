import React, { useState, useEffect } from 'react'
import { Plus, Search, Download, Phone, Star, ChevronDown, MessageSquare, AlertCircle } from 'lucide-react'
import { useSchoolInfo } from '../../hooks/useSchoolInfo.js'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'

export default function QueryHelpdesk() {
  const { schoolEmailDomain, schoolName } = useSchoolInfo()
  const { selectedStudentIds, children } = useSelectedStudents()
  const [showNewQueryForm, setShowNewQueryForm] = useState(false)
  const [newQuery, setNewQuery] = useState({
    category: 'Academic',
    priority: 'NORMAL',
    title: '',
    description: ''
  })

  const selectedStudent = children.find(child => selectedStudentIds.includes(child.id))

  // Get parent name
  const getParentName = () => {
    const user = JSON.parse(sessionStorage.getItem('sms_authenticated_user') || '{}')
    return user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}`
      : 'Guardian'
  }

  const handleSubmitQuery = async (e) => {
    e.preventDefault()
    
    // This is a placeholder - in production, this would call an API
    alert('Query submission functionality will be available once the backend complaint API is configured for parents.')
    
    // Reset form
    setNewQuery({
      category: 'Academic',
      priority: 'NORMAL',
      title: '',
      description: ''
    })
    setShowNewQueryForm(false)
  }

  const categories = [
    { value: 'Academic', label: 'Academic Affairs', icon: '📚' },
    { value: 'Fees', label: 'Fees & Accounts', icon: '💰' },
    { value: 'Transport', label: 'Bus & Transport', icon: '🚌' },
    { value: 'Exams', label: 'Exams & Records', icon: '📝' },
    { value: 'Health', label: 'Health & Wellness', icon: '🏥' },
    { value: 'General', label: 'General Inquiry', icon: '💬' }
  ]

  const priorities = [
    { value: 'LOW', label: 'Routine', sub: '48h SLA', color: 'var(--primary)' },
    { value: 'NORMAL', label: 'Normal', sub: '24h SLA', color: '#3b82f6' },
    { value: 'HIGH', label: 'Priority', sub: '12h SLA', color: '#f97316' },
    { value: 'URGENT', label: 'Urgent', sub: 'Same Day', color: 'var(--red)' }
  ]

  const escalationContacts = [
    { 
      name: 'Academic Coordinator', 
      role: `Academics • academic${schoolEmailDomain}`, 
      ext: 'Office Hours', 
      hours: 'Mon-Fri 9:00 AM – 4:00 PM', 
      available: true 
    },
    { 
      name: 'Accounts Department', 
      role: `Fees & Finance • accounts${schoolEmailDomain}`, 
      ext: 'Office Hours', 
      hours: 'Mon-Fri 9:00 AM – 2:00 PM', 
      available: true 
    },
    { 
      name: 'Transport Coordinator', 
      role: `Bus & Routes • transport${schoolEmailDomain}`, 
      ext: 'During School Hours', 
      hours: 'Direct contact for transport queries', 
      available: true 
    },
    { 
      name: 'Principal\'s Office', 
      role: `General Grievances • principal${schoolEmailDomain}`, 
      ext: '', 
      hours: 'Response within 5 business days', 
      available: false 
    },
  ]

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Support & Assistance</a>
        <span>›</span>
        <span>Parent Query & Helpdesk</span>
      </div>
      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <div className="flex items-center gap-10 mb-4">
            <h1 className="page-title">Parent Query & Helpdesk</h1>
            <span className="tag tag-blue">24/7 Support</span>
          </div>
          <p className="page-subtitle">
            Submit queries and track responses for academic, administrative, transport, and other school-related concerns for{' '}
            {selectedStudent 
              ? `${selectedStudent.name} (Grade ${selectedStudent.grade}-${selectedStudent.section})`
              : 'your child'
            }.
          </p>
        </div>
        <div className="flex gap-10 flex-wrap">
          <button className="btn btn-primary btn-sm" onClick={() => setShowNewQueryForm(true)}>
            <Plus size={14} /> Raise New Query
          </button>
        </div>
      </div>

      {/* Info Notice */}
      <div style={{ 
        background: 'var(--blue-light)', 
        border: '1px solid #bfdbfe', 
        borderRadius: 12, 
        padding: '16px 20px', 
        marginBottom: 20 
      }}>
        <div className="flex items-start gap-12">
          <AlertCircle size={20} style={{ color: '#3b82f6', flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#1e40af', marginBottom: 4 }}>
              Query & Helpdesk System
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              The comprehensive query tracking system is currently being configured. For immediate assistance, please use the contact information in the Escalation Matrix below or reach out directly via the email addresses provided.
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-4 mb-20">
        {[
          { 
            label: 'AVAILABLE CATEGORIES', 
            value: categories.length, 
            sub: 'Query types',
            icon: '📋', 
            color: 'var(--blue)' 
          },
          { 
            label: 'RESPONSE TIME', 
            value: '24h', 
            sub: 'Average SLA',
            icon: '⏱', 
            color: 'var(--primary)' 
          },
          { 
            label: 'SUPPORT HOURS', 
            value: '24/7', 
            sub: 'Always available',
            icon: '🕐', 
            color: '#8b5cf6' 
          },
          { 
            label: 'CONTACT POINTS', 
            value: escalationContacts.length, 
            sub: 'Direct contacts',
            icon: '📞', 
            color: '#f97316' 
          },
        ].map((s, i) => (
          <div key={i} className="stat-card" style={{ borderTop: `3px solid ${s.color}`, textAlign: 'center' }}>
            <div className="stat-label" style={{ justifyContent: 'center' }}>
              {s.icon} {s.label}
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Student Info */}
      {selectedStudent && (
        <div className="card mb-20" style={{ background: 'var(--border-light)' }}>
          <div className="card-body" style={{ padding: '14px 20px' }}>
            <div className="grid grid-3" style={{ gap: 20 }}>
              <div className="flex items-center gap-10">
                <div className="avatar avatar-sm" style={{ background: 'var(--primary)', fontSize: 12 }}>
                  {selectedStudent.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                    STUDENT
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{selectedStudent.name}</div>
                </div>
              </div>
              <div className="flex items-center gap-10">
                <div style={{ fontSize: 20 }}>📚</div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                    CLASS
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    Grade {selectedStudent.grade}-{selectedStudent.section}
                    {selectedStudent.rollNumber && ` (Roll ${selectedStudent.rollNumber})`}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-10">
                <div style={{ fontSize: 20 }}>👤</div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                    GUARDIAN
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{getParentName()}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="two-col">
        {/* Main Content */}
        <div>
          {/* New Query Form */}
          {showNewQueryForm ? (
            <div className="card mb-20">
              <div className="card-header">
                <div className="card-title">Submit New Query</div>
                <button 
                  className="btn btn-secondary btn-xs"
                  onClick={() => setShowNewQueryForm(false)}
                >
                  Cancel
                </button>
              </div>
              <div className="card-body" style={{ padding: '16px' }}>
                <form onSubmit={handleSubmitQuery}>
                  <div className="form-group">
                    <label className="form-label">Query Category *</label>
                    <select 
                      className="form-input"
                      value={newQuery.category}
                      onChange={(e) => setNewQuery({...newQuery, category: e.target.value})}
                      required
                    >
                      {categories.map(cat => (
                        <option key={cat.value} value={cat.value}>
                          {cat.icon} {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Priority Level *</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                      {priorities.map(p => (
                        <div 
                          key={p.value}
                          onClick={() => setNewQuery({...newQuery, priority: p.value})}
                          style={{ 
                            padding: '10px', 
                            borderRadius: 8, 
                            border: `2px solid ${newQuery.priority === p.value ? p.color : 'var(--border)'}`,
                            background: newQuery.priority === p.value ? p.color + '10' : 'white',
                            textAlign: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          <div style={{ 
                            fontWeight: 700, 
                            fontSize: 13, 
                            color: newQuery.priority === p.value ? p.color : 'var(--text-secondary)',
                            marginBottom: 2
                          }}>
                            {p.label}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                            {p.sub}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Query Title *</label>
                    <input 
                      className="form-input" 
                      placeholder="Brief summary of your query"
                      value={newQuery.title}
                      onChange={(e) => setNewQuery({...newQuery, title: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Detailed Description *</label>
                    <textarea 
                      className="form-input" 
                      rows={5} 
                      placeholder="Provide detailed context, dates, names, or any relevant information..."
                      value={newQuery.description}
                      onChange={(e) => setNewQuery({...newQuery, description: e.target.value})}
                      style={{ resize: 'vertical' }}
                      required
                    ></textarea>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Supporting Document (Optional)</label>
                    <div style={{ 
                      border: '2px dashed var(--border)', 
                      borderRadius: 8, 
                      padding: '20px', 
                      textAlign: 'center',
                      background: 'var(--border-light)',
                      cursor: 'pointer'
                    }}>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        📎 Click to upload receipt, medical note, or other document
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                        PDF, PNG, JPG up to 10MB
                      </div>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    Submit Query
                  </button>
                </form>
              </div>
            </div>
          ) : (
            /* Category Cards */
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>
                Query Categories
              </div>
              
              <div className="grid grid-2" style={{ gap: 16, marginBottom: 20 }}>
                {categories.map((cat, i) => (
                  <div 
                    key={i}
                    className="card"
                    style={{ 
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      border: '1px solid var(--border)'
                    }}
                    onClick={() => {
                      setNewQuery({...newQuery, category: cat.value})
                      setShowNewQueryForm(true)
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--primary)'
                      e.currentTarget.style.transform = 'translateY(-2px)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border)'
                      e.currentTarget.style.transform = 'translateY(0)'
                    }}
                  >
                    <div className="card-body" style={{ padding: '16px' }}>
                      <div style={{ fontSize: 32, marginBottom: 8 }}>{cat.icon}</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                        {cat.label}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Click to submit query
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* How it Works */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">How the Helpdesk Works</div>
                </div>
                <div className="card-body" style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {[
                      { 
                        step: '1', 
                        title: 'Submit Your Query', 
                        desc: 'Select a category and provide detailed information about your concern.',
                        icon: '📝'
                      },
                      { 
                        step: '2', 
                        title: 'Automatic Routing', 
                        desc: 'Your query is automatically routed to the appropriate department.',
                        icon: '🔄'
                      },
                      { 
                        step: '3', 
                        title: 'Response & Resolution', 
                        desc: 'Receive updates and responses within the committed SLA timeframe.',
                        icon: '✅'
                      }
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-12">
                        <div style={{ 
                          width: 40, 
                          height: 40, 
                          borderRadius: '50%',
                          background: 'var(--primary-lighter)',
                          border: '2px solid var(--primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 18,
                          flexShrink: 0
                        }}>
                          {item.icon}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                            Step {item.step}: {item.title}
                          </div>
                          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                            {item.desc}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Escalation Matrix */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Direct Contact Points</div>
              <span style={{ fontSize: 18 }}>📞</span>
            </div>
            <div className="card-body" style={{ padding: '12px 16px' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                For immediate assistance, contact the relevant department directly:
              </div>
              {escalationContacts.map((contact, i) => (
                <div 
                  key={i} 
                  className="flex items-start gap-10" 
                  style={{ 
                    padding: '10px 0', 
                    borderBottom: i < escalationContacts.length - 1 ? '1px solid var(--border-light)' : 'none' 
                  }}
                >
                  <div className="avatar avatar-sm" style={{ 
                    background: i === 0 ? 'var(--primary)' : i === 1 ? '#f97316' : i === 2 ? '#3b82f6' : '#8b5cf6',
                    fontSize: 11,
                    flexShrink: 0
                  }}>
                    {contact.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 2 }}>
                      {contact.name}
                      {contact.available && (
                        <span className="tag tag-green" style={{ fontSize: 9, marginLeft: 6 }}>
                          Available
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--blue)', marginBottom: 2, wordBreak: 'break-word' }}>
                      {contact.role}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {contact.hours}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SLA Commitments */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Response Time SLA</div>
            </div>
            <div className="card-body" style={{ padding: '12px 16px' }}>
              {priorities.map((p, i) => (
                <div 
                  key={i}
                  className="flex items-center justify-between"
                  style={{ 
                    padding: '8px 0', 
                    borderBottom: i < priorities.length - 1 ? '1px solid var(--border-light)' : 'none' 
                  }}
                >
                  <div className="flex items-center gap-8">
                    <div style={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: '50%',
                      background: p.color,
                      flexShrink: 0
                    }}></div>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>
                      {p.label}
                    </span>
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
                    {p.sub}
                  </span>
                </div>
              ))}
              <div style={{ 
                marginTop: 12, 
                padding: '10px 12px', 
                background: 'var(--primary-lighter)', 
                borderRadius: 8,
                fontSize: 12,
                color: 'var(--text-secondary)'
              }}>
                💡 SLA = Service Level Agreement - Guaranteed response time
              </div>
            </div>
          </div>

          {/* School Contact */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">School Office</div>
            </div>
            <div className="card-body" style={{ padding: '14px 16px' }}>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                  SCHOOL NAME
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {schoolName}
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                  GENERAL INQUIRIES
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--blue)' }}>
                  contact{schoolEmailDomain}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                  OFFICE HOURS
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  Mon-Fri: 8:00 AM – 4:00 PM
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Contact */}
          <div style={{ 
            background: 'var(--red-light)', 
            border: '2px solid #fecaca', 
            borderRadius: 10, 
            padding: '14px 16px' 
          }}>
            <div className="flex items-center gap-8 mb-8">
              <Phone size={16} style={{ color: 'var(--red)' }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--red)' }}>
                EMERGENCY CONTACT
              </span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>
              For urgent matters requiring immediate attention during school hours.
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              School Office Hours:<br />Monday to Friday<br />8:00 AM – 4:00 PM
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
