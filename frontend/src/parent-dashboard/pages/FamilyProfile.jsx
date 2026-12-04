import React, { useState, useEffect } from 'react'
import { Download, Eye, Shield, Phone, MapPin, AlertCircle, Plus, ChevronDown, Loader, Mail } from 'lucide-react'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'
import { useSchoolInfo } from '../../hooks/useSchoolInfo.js'

export default function FamilyProfile() {
  const { selectedStudentIds, children, setSelectedStudentIds } = useSelectedStudents()
  const { schoolName } = useSchoolInfo()
  const [loading, setLoading] = useState(true)
  const [parentData, setParentData] = useState(null)
  const [switchStates, setSwitchStates] = useState([true, true, true])

  const selectedChild = children.find(child => child.id === selectedStudentIds[0])

  useEffect(() => {
    loadProfileData()
  }, [selectedStudentIds])

  const loadProfileData = async () => {
    if (!selectedChild) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      // In a real implementation, you'd fetch parent profile data
      // For now, we'll use the data we have from the student context
      setParentData({
        // Parent data would come from API
        loaded: true
      })
    } catch (error) {
      console.error('Error loading profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleSwitch = (i) => {
    const next = [...switchStates]
    next[i] = !next[i]
    setSwitchStates(next)
  }

  const switchStudent = (studentId) => {
    setSelectedStudentIds([studentId])
  }

  const getInitials = (name) => {
    if (!name) return '?'
    const parts = name.split(' ')
    if (parts.length >= 2) {
      return parts[0][0] + parts[1][0]
    }
    return name.substring(0, 2).toUpperCase()
  }

  const commPrefs = [
    { label: 'Critical SMS Alerts', desc: 'Gate In/Out, Bus breakdown alerts, Emergency advisories.', enabled: true },
    { label: 'WhatsApp Daily Broadcasts', desc: 'Daily homework digests, attendance confirmation, report cards', enabled: true },
    { label: 'Email Newsletters & Finance', desc: 'Instant / As Published • Weekly Consolidated', enabled: true },
  ]

  if (loading) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center' }}>
        <Loader size={32} className="spin" style={{ margin: '0 auto 12px', color: 'var(--primary)' }} />
        <div style={{ fontSize: 16, color: 'var(--text-muted)' }}>Loading profile...</div>
      </div>
    )
  }

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Overview</a>
        <span>›</span>
        <span>Family Profile & Records</span>
      </div>
      
      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <div className="flex items-center gap-10 mb-4">
            <h1 className="page-title">Parent Profile & Family Management</h1>
            <span className="tag tag-green">Active Profile</span>
          </div>
          <p className="page-subtitle">
            Manage family information, emergency contacts, and communication preferences for{' '}
            <strong>{schoolName}</strong>
          </p>
        </div>
        <button className="btn btn-secondary btn-sm">
          <Download size={14} /> Download Profile PDF
        </button>
      </div>

      {/* Student Switcher */}
      {children.length > 1 && (
        <div className="card mb-20" style={{ background: 'var(--primary-lighter)', border: '1.5px solid #bbf7d0' }}>
          <div className="card-body" style={{ padding: '14px 20px' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
              ENROLLED WARDS UNDER GUARDIANSHIP
            </div>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>Switch Active Student Profile</div>
            <div className="flex items-center gap-12 flex-wrap">
              {children.map((child) => {
                const isActive = child.id === selectedStudentIds[0]
                return (
                  <div
                    key={child.id}
                    onClick={() => !isActive && switchStudent(child.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      background: isActive ? 'var(--primary)' : 'white',
                      border: isActive ? 'none' : '1px solid var(--border)',
                      borderRadius: 10,
                      padding: '10px 14px',
                      color: isActive ? 'white' : 'var(--text-primary)',
                      cursor: isActive ? 'default' : 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--border-light)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: 14,
                        color: isActive ? 'white' : 'var(--text-muted)'
                      }}
                    >
                      {getInitials(child.name)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {child.name} {isActive && '● Active'}
                      </div>
                      <div style={{ fontSize: 11.5, opacity: isActive ? 0.8 : 1, color: isActive ? 'white' : 'var(--text-muted)' }}>
                        {child.grade && child.section ? `Grade ${child.grade}-${child.section}` : 'Student'} • Roll #{child.rollNumber || 'N/A'}
                      </div>
                    </div>
                    {!isActive && (
                      <button className="btn btn-secondary btn-xs">Switch</button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <div className="two-col mb-20">
        {/* Primary Student Information */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              STUDENT INFORMATION
            </div>
          </div>
          <div className="section-title" style={{ marginBottom: 14 }}>
            <span>Current Student Details</span>
            <span style={{ fontSize: 18 }}>👨‍🎓</span>
          </div>

          {selectedChild ? (
            <div className="card mb-16" style={{ border: '1.5px solid var(--primary)' }}>
              <div className="card-body" style={{ padding: '16px' }}>
                <div className="flex items-center gap-12 mb-12">
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      background: 'var(--primary-light)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: 20,
                      color: 'var(--primary)'
                    }}
                  >
                    {getInitials(selectedChild.name)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 2 }}>{selectedChild.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {selectedChild.grade && selectedChild.section 
                        ? `Grade ${selectedChild.grade} - Section ${selectedChild.section}` 
                        : 'Student'}
                    </div>
                  </div>
                  <span className="tag tag-green">Active</span>
                </div>

                <div className="grid grid-2" style={{ gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                      ROLL NUMBER
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedChild.rollNumber || 'Not assigned'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                      ADMISSION NUMBER
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedChild.admissionNumber || 'N/A'}</div>
                  </div>
                  {selectedChild.phoneNumber && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                        PHONE NUMBER
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedChild.phoneNumber}</div>
                    </div>
                  )}
                  {selectedChild.bloodGroup && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                        BLOOD GROUP
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedChild.bloodGroup}</div>
                    </div>
                  )}
                </div>

                {selectedChild.address && (
                  <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--border-light)', borderRadius: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                      <MapPin size={12} style={{ display: 'inline', marginRight: 4 }} />
                      ADDRESS
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{selectedChild.address}</div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="card mb-16">
              <div className="card-body" style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No student selected
              </div>
            </div>
          )}

          {/* Parent Contact Information */}
          {selectedChild && (selectedChild.parentName || selectedChild.parentEmail || selectedChild.parentPhone) && (
            <div className="card mb-16">
              <div className="card-header">
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                    GUARDIAN CONTACT
                  </div>
                  <div className="card-title">Parent Information</div>
                </div>
              </div>
              <div className="card-body" style={{ padding: '14px 16px' }}>
                {selectedChild.parentName && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                      NAME
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedChild.parentName}</div>
                  </div>
                )}
                {selectedChild.parentPhone && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                      <Phone size={12} style={{ display: 'inline', marginRight: 4 }} />
                      PHONE
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedChild.parentPhone}</div>
                  </div>
                )}
                {selectedChild.parentEmail && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                      <Mail size={12} style={{ display: 'inline', marginRight: 4 }} />
                      EMAIL
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600, wordBreak: 'break-word' }}>
                      {selectedChild.parentEmail}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Transport Information */}
          {selectedChild && selectedChild.hasTransport && (
            <div className="card">
              <div className="card-header">
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                    TRANSPORT SERVICE
                  </div>
                  <div className="card-title">Bus Route Assignment</div>
                </div>
                <span className="tag tag-blue" style={{ fontSize: 10 }}>Active</span>
              </div>
              <div className="card-body" style={{ padding: '14px 16px' }}>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  🚌 This student is assigned to a bus route
                </div>
                <button 
                  className="btn btn-secondary btn-sm" 
                  style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
                  onClick={() => window.location.href = '/parent/dashboard/commute-bus'}
                >
                  View Transport Details
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Communication Preferences */}
          <div className="card">
            <div className="card-header">
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                  NOTIFICATION SETTINGS
                </div>
                <div className="card-title">Communication Preferences</div>
                <div className="card-subtitle">Manage how you receive updates from the school</div>
              </div>
              <span style={{ fontSize: 16, cursor: 'pointer' }}>⚙</span>
            </div>
            <div className="card-body" style={{ padding: '12px 16px' }}>
              {commPrefs.map((pref, i) => (
                <div
                  key={i}
                  className="flex items-start gap-12"
                  style={{
                    padding: '10px 0',
                    borderBottom: i < commPrefs.length - 1 ? '1px solid var(--border-light)' : 'none'
                  }}
                >
                  <div className="flex-1">
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{pref.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{pref.desc}</div>
                  </div>
                  <div className={`switch ${switchStates[i] ? 'on' : ''}`} onClick={() => toggleSwitch(i)}></div>
                </div>
              ))}
              
              <div style={{ padding: '10px 0', marginTop: 8, borderTop: '1px solid var(--border-light)' }}>
                <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 4 }}>Correspondence Language</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                  All portal notices & official circulars
                </div>
                <select className="form-input" style={{ maxWidth: 160 }}>
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Kannada</option>
                </select>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Quick Actions</div>
                <div className="card-subtitle">Common profile operations</div>
              </div>
            </div>
            <div className="card-body" style={{ padding: '12px 16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                  <Download size={14} /> Download Student ID Card
                </button>
                <button className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                  <Download size={14} /> Download Bonafide Certificate
                </button>
                <button className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }}>
                  <AlertCircle size={14} /> Request Profile Update
                </button>
              </div>
            </div>
          </div>

          {/* Help & Support */}
          <div className="card" style={{ background: 'var(--blue-light)', border: '1.5px solid #bfdbfe' }}>
            <div className="card-body" style={{ padding: '14px 16px' }}>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4, color: 'var(--blue)' }}>
                Need to Update Information?
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
                Contact the school office for profile updates, document submissions, or corrections.
              </div>
              <button className="btn btn-primary btn-sm">Contact School Office</button>
            </div>
          </div>
        </div>
      </div>

      {/* Compliance Footer */}
      <div
        style={{
          background: 'var(--border-light)',
          borderRadius: 10,
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div className="flex items-start gap-10">
          <Shield size={16} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            <strong>Privacy & Data Protection:</strong> Student and family information is securely stored and
            protected. Changes to critical information require verification through the school office.
          </div>
        </div>
      </div>
    </div>
  )
}
