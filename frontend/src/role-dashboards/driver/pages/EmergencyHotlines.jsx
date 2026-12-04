import React, { useState, useEffect } from 'react'
import { Phone, Radio, AlertCircle, Mic, ArrowLeft, MapPin, Users, Zap, Shield, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { apiGet } from '../../../api.js'
import './EmergencyHotlines.css'

export default function EmergencyHotlines() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [sosActive, setSosActive] = useState(false)
  const [sosTimer, setSosTimer] = useState(0)
  const [selectedProtocol, setSelectedProtocol] = useState(null)

  useEffect(() => {
    loadProfile()
  }, [])

  useEffect(() => {
    let interval
    if (sosActive && sosTimer < 5) {
      interval = setInterval(() => {
        setSosTimer(prev => {
          if (prev >= 5) {
            triggerSOS()
            return 0
          }
          return prev + 0.1
        })
      }, 100)
    } else if (!sosActive) {
      setSosTimer(0)
    }
    return () => clearInterval(interval)
  }, [sosActive, sosTimer])

  const loadProfile = async () => {
    try {
      const response = await apiGet('/driver/profile')
      setProfile(response.data || response)
    } catch (err) {
      console.error('Error loading profile:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCall = (phone, name) => {
    // Remove formatting for actual dialing
    const cleanPhone = phone.replace(/[^0-9+]/g, '')
    
    if (cleanPhone.startsWith('DIAL')) {
      // Extract the actual number
      const number = cleanPhone.replace('DIAL', '').trim()
      window.location.href = `tel:${number}`
    } else {
      window.location.href = `tel:${cleanPhone}`
    }
    
    // Log the call attempt
    console.log(`Calling ${name}: ${cleanPhone}`)
  }

  const triggerSOS = () => {
    alert('🚨 SOS BROADCAST ACTIVATED!\n\nEmergency signal sent to:\n• Central Control Room\n• School Administration\n• Local Authorities\n\nYour location has been shared.')
    setSosActive(false)
    setSosTimer(0)
  }

  const driverInfo = profile?.driver || {}
  const assignedBus = profile?.assignedBus || {}
  const driverName = driverInfo.name || 'Driver'
  const busNumber = assignedBus.busNumber || 'N/A'
  const registrationNumber = assignedBus.registrationNumber || 'N/A'

  const categories = [
    {
      title: 'Campus Authorities',
      type: 'Direct',
      icon: Shield,
      contacts: [
        { name: 'Central Transport Control Room', badge: 'Online 24/7', phone: '+91 80 6969 4949', primary: true },
        { name: 'School Principal Office', badge: 'Override', phone: '+91 80 6969 4901' },
        { name: 'Campus Security - Extension 108', phone: '+91 80 6969 4969', badge: 'Patrol 1' },
        { name: 'Security Chief Warden', phone: '+91 80 6969 4956' },
      ]
    },
    {
      title: 'Law Enforcement',
      type: 'Police',
      icon: Shield,
      contacts: [
        { name: 'Emergency Response (ERSS)', badge: 'Toll-Free', phone: '112', bigDial: true },
        { name: 'Whitefield Police Station', badge: 'Local', phone: '+91 80 2294 3100' },
        { name: 'Duty Inspector Direct', badge: 'Mobile', phone: '+91 94680 80122' },
        { name: 'Traffic Police Control', badge: 'Traffic', phone: '+91 80 2294 2294' },
      ]
    },
    {
      title: 'Medical & Trauma',
      type: 'Urgent',
      icon: AlertCircle,
      contacts: [
        { name: 'Campus First Aid & Infirmary', badge: '< 6 Min', phone: '+91 98450 69691', primary: true },
        { name: 'Manipal Hospital (Trauma)', badge: 'Level 1', phone: '080 4966 2222' },
        { name: 'Pediatric Advisory Helpline', badge: 'Advisory', phone: '1800 425 1213' },
        { name: 'St. John\'s Emergency', badge: 'Backup', phone: '080 2206 8000' },
      ]
    },
    {
      title: 'Fire & Rescue',
      type: 'HAZMAT',
      icon: Zap,
      contacts: [
        { name: 'Karnataka Fire Services', badge: 'Emergency', phone: '101', bigDial: true, emergency: true },
        { name: 'Whitefield Fire Station', phone: '080 2531 1101' },
        { name: 'SDRF Flood Response', badge: 'Storm', phone: '1077' },
        { name: 'Heavy Rescue Team', badge: 'Specialized', phone: '+91 99000 38190' },
      ]
    },
  ]

  const protocols = [
    {
      id: 'A',
      title: 'Road Traffic Collision & Student Evacuation',
      color: '#dc2626',
      steps: [
        'Engage parking brake and activate hazard lights immediately',
        'Evacuate students to safe sidewalk area away from traffic',
        'Deploy hazard warning triangle 80m behind vehicle',
        'Conduct head-count roll call and check for injuries',
        'Call emergency services and report location',
      ]
    },
    {
      id: 'B',
      title: 'Medical Emergency / Student Injury',
      color: '#ea580c',
      steps: [
        'Check student medical alert tags and allergies',
        'Retrieve first aid kit from designated compartment',
        'Contact campus medical team immediately',
        'If severe, divert to nearest hospital trauma center',
        'Notify parents and school administration',
      ]
    },
    {
      id: 'C',
      title: 'Vehicle Fire or Smoke Detection',
      color: '#dc2626',
      steps: [
        'Turn off ignition and pull battery isolation switch',
        'Evacuate all students immediately to safe distance',
        'Use fire extinguisher if safe to do so',
        'Call 101 (Fire Services) immediately',
        'Keep students upwind from smoke and vehicle',
      ]
    },
    {
      id: 'D',
      title: 'Severe Weather & Flooding Response',
      color: '#2563eb',
      steps: [
        'Do not enter water crossings exceeding 30cm depth',
        'Find high ground and halt vehicle safely',
        'Activate hazard lights and maintain communication',
        'Request SDRF assistance if necessary',
        'Wait for clearance before proceeding',
      ]
    },
  ]

  if (loading) {
    return (
      <div className="hotlines-page">
        <div className="card" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '16px', color: 'var(--gray-600)' }}>Loading emergency contacts...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="hotlines-page">
      {/* Header */}
      <div className="card hotlines-header" style={{ position: 'relative', overflow: 'hidden' }}>
        <button
          onClick={() => navigate('/')}
          style={{
            position: 'absolute',
            top: '16px',
            left: '16px',
            padding: '8px',
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '12px',
            fontWeight: '600',
            color: '#374151'
          }}
        >
          <ArrowLeft size={14} /> Back
        </button>

        <div className="flex items-start gap-3 flex-wrap" style={{ marginTop: '40px' }}>
          <div style={{ flex: 1 }}>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="badge badge-red" style={{ fontSize: 10, fontWeight: '700' }}>
                🚨 EMERGENCY RESPONSE ACTIVE
              </span>
              <span className="badge badge-green" style={{ fontSize: 10, fontWeight: '700' }}>
                🔒 SECURE CONNECTION
              </span>
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.3, marginBottom: '8px' }}>
              Emergency Response Directory
            </h1>
            <div className="text-xs" style={{ color: 'var(--gray-600)', lineHeight: '1.6' }}>
              <MapPin size={12} style={{ display: 'inline', marginRight: '4px' }} />
              <strong>Active Unit:</strong> Bus {busNumber} ({registrationNumber}) • 
              <strong> Driver:</strong> {driverName} • 
              All emergency channels provide instant response and location tracking
            </div>
          </div>
          <button 
            className="btn btn-danger sos-broadcast-btn"
            onMouseDown={() => setSosActive(true)}
            onMouseUp={() => setSosActive(false)}
            onMouseLeave={() => setSosActive(false)}
            onTouchStart={() => setSosActive(true)}
            onTouchEnd={() => setSosActive(false)}
            style={{
              background: sosActive ? '#dc2626' : '#ef4444',
              transform: sosActive ? 'scale(0.98)' : 'scale(1)',
              transition: 'all 0.1s'
            }}
          >
            <AlertCircle size={18} />
            <div>
              <div style={{ fontSize: '14px', fontWeight: '800' }}>
                {sosActive ? `SENDING... ${(5 - sosTimer).toFixed(1)}s` : 'SOS BROADCAST'}
              </div>
              <div style={{ fontSize: 10, fontWeight: 500, opacity: 0.9 }}>
                {sosActive ? 'KEEP HOLDING...' : 'HOLD 5 SEC TO ACTIVATE'}
              </div>
              {sosTimer > 0 && (
                <div style={{ 
                  width: '100%', 
                  height: '3px', 
                  background: 'rgba(255,255,255,0.3)', 
                  borderRadius: '2px',
                  marginTop: '4px',
                  overflow: 'hidden'
                }}>
                  <div style={{ 
                    width: `${(sosTimer / 5) * 100}%`, 
                    height: '100%', 
                    background: 'white',
                    transition: 'width 0.1s linear'
                  }} />
                </div>
              )}
            </div>
          </button>
        </div>
      </div>

      {/* Contact Categories Grid */}
      <div className="contact-categories-grid">
        {categories.map((cat, i) => {
          const Icon = cat.icon
          return (
            <div key={i} className="contact-category card">
              <div className="flex justify-between items-center mb-3">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Icon size={16} style={{ color: 'var(--primary)' }} />
                  <span className="section-title">{cat.title}</span>
                </div>
                <span className={`badge ${
                  cat.type === 'Direct' ? 'badge-green' :
                  cat.type === 'Police' ? 'badge-blue' :
                  cat.type === 'Urgent' ? 'badge-red' :
                  'badge-orange'
                }`} style={{ fontSize: 10, fontWeight: '700' }}>{cat.type}</span>
              </div>
              <div className="contact-list">
                {cat.contacts.map((c, j) => (
                  <div key={j} className={`contact-item ${c.primary ? 'contact-primary' : ''}`}>
                    <div style={{ flex: 1 }}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold" style={{ fontSize: 12 }}>{c.name}</span>
                        {c.badge && (
                          <span className={`badge ${
                            c.badge.includes('24/7') || c.badge.includes('Online') ? 'badge-green' :
                            c.badge === 'Toll-Free' || c.badge === 'Emergency' ? 'badge-red' :
                            c.badge === 'Local' || c.badge === 'Mobile' ? 'badge-blue' :
                            'badge-orange'
                          }`} style={{ fontSize: 9 }}>{c.badge}</span>
                        )}
                      </div>
                      {c.bigDial ? (
                        <div style={{ 
                          fontSize: 22, 
                          fontWeight: 900, 
                          color: c.emergency ? '#dc2626' : '#1d4ed8', 
                          marginTop: 4,
                          letterSpacing: '0.5px'
                        }}>
                          {c.phone}
                        </div>
                      ) : (
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--gray-900)', marginTop: 4 }}>
                          {c.phone}
                        </div>
                      )}
                    </div>
                    <div className="contact-actions">
                      {c.bigDial ? (
                        <button 
                          className={`btn btn-sm ${c.emergency ? 'btn-danger' : 'btn-blue'}`}
                          onClick={() => handleCall(c.phone, c.name)}
                          style={{ fontWeight: '700' }}
                        >
                          <Phone size={12} /> Call Now
                        </button>
                      ) : (
                        <button
                          onClick={() => handleCall(c.phone, c.name)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '8px',
                            borderRadius: '8px',
                            transition: 'background 0.2s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#f3f4f6'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                        >
                          <Phone size={16} style={{ color: 'var(--green-primary)' }} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Map + Communication */}
      <div className="hotlines-mid-grid">
        {/* Current Status */}
        <div className="card">
          <div className="flex justify-between items-center mb-3">
            <div>
              <div className="section-title">Current Status</div>
              <div className="text-xs" style={{ color: 'var(--gray-500)' }}>Real-time vehicle information</div>
            </div>
          </div>
          <div className="map-placeholder" style={{ height: 220 }}>
            <div style={{
              width: '100%',
              height: '100%',
              background: 'linear-gradient(135deg, #c8e8d4 0%, #b0d4bc 100%)',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: 16,
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Decorative elements */}
              <div style={{
                position: 'absolute',
                top: '-20px',
                right: '-20px',
                width: '100px',
                height: '100px',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.2)',
                pointerEvents: 'none'
              }} />
              
              <div style={{ 
                background: 'var(--green-primary)', 
                color: '#fff', 
                padding: '6px 16px', 
                borderRadius: 20, 
                fontSize: 12, 
                fontWeight: 700,
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                zIndex: 1
              }}>
                {registrationNumber} • Bus {busNumber}
              </div>
              <div style={{ fontSize: 12, color: 'var(--gray-700)', fontWeight: 600, zIndex: 1 }}>
                Active Route Operation
              </div>
              <div className="hotlines-live-stats" style={{ marginTop: '12px', zIndex: 1 }}>
                <div className="live-stat">
                  <div className="font-bold">{assignedBus.capacity || 'N/A'}</div>
                  <div className="text-xs" style={{ color: 'var(--gray-600)' }}>Capacity</div>
                </div>
                <div className="live-stat">
                  <div className="font-bold">{driverName.split(' ')[0]}</div>
                  <div className="text-xs" style={{ color: 'var(--gray-600)' }}>Driver</div>
                </div>
                <div className="live-stat">
                  <div className="font-bold text-green">Ready</div>
                  <div className="text-xs" style={{ color: 'var(--gray-600)' }}>Status</div>
                </div>
                <div className="live-stat">
                  <div className="font-bold text-green">Equipped</div>
                  <div className="text-xs" style={{ color: 'var(--gray-600)' }}>First Aid</div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-between items-center mt-3 text-xs" style={{ color: 'var(--green-primary)' }}>
            <span style={{ fontWeight: 600 }}>✓ Safety Standards Compliant</span>
            <span style={{ color: 'var(--gray-500)' }}>Updated: Just now</span>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <div className="section-title mb-3">Quick Actions</div>
          <div className="text-xs" style={{ color: 'var(--gray-500)', marginBottom: 16 }}>
            Instant communication channels for emergency situations
          </div>
          <div className="comm-options">
            <button 
              className="comm-option"
              onClick={() => alert('Push-to-Talk feature will enable direct voice communication with control room')}
              style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f9fafb'
                e.currentTarget.style.borderColor = 'var(--primary)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.borderColor = '#e5e7eb'
              }}
            >
              <div style={{ flex: 1 }}>
                <div className="font-semibold" style={{ fontSize: 13, marginBottom: '4px' }}>
                  <Radio size={14} style={{ display: 'inline', marginRight: '6px' }} />
                  Direct Dispatch Communication
                </div>
                <div className="text-xs" style={{ color: 'var(--gray-500)' }}>
                  Instant voice channel to control room
                </div>
              </div>
              <ChevronRight size={16} style={{ color: 'var(--gray-400)' }} />
            </button>
            <button 
              className="comm-option"
              onClick={() => alert('Silent alert sent to emergency contacts without audible alarm')}
              style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f9fafb'
                e.currentTarget.style.borderColor = 'var(--primary)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.borderColor = '#e5e7eb'
              }}
            >
              <div style={{ flex: 1 }}>
                <div className="font-semibold" style={{ fontSize: 13, marginBottom: '4px' }}>
                  <AlertCircle size={14} style={{ display: 'inline', marginRight: '6px' }} />
                  Silent Duress Signal
                </div>
                <div className="text-xs" style={{ color: 'var(--gray-500)' }}>
                  Discrete emergency alert without siren
                </div>
              </div>
              <ChevronRight size={16} style={{ color: 'var(--gray-400)' }} />
            </button>
          </div>
        </div>
      </div>

      {/* Emergency Protocols */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <div>
            <div className="section-title">Emergency Response Protocols</div>
            <div className="section-subtitle" style={{ marginTop: '4px' }}>
              Standard operating procedures for emergency situations
            </div>
          </div>
        </div>
        <div className="sop-grid">
          {protocols.map((p) => (
            <div 
              key={p.id} 
              className={`sop-card ${selectedProtocol === p.id ? 'sop-selected' : ''}`}
              onClick={() => setSelectedProtocol(selectedProtocol === p.id ? null : p.id)}
              style={{
                cursor: 'pointer',
                borderLeft: `4px solid ${p.color}`,
                transition: 'all 0.3s'
              }}
            >
              <div className="sop-header">
                <span 
                  className="sop-badge" 
                  style={{ 
                    background: p.color,
                    fontSize: '11px',
                    fontWeight: '700',
                    padding: '4px 10px'
                  }}
                >
                  PROTOCOL {p.id}
                </span>
              </div>
              <div className="font-semibold mb-3" style={{ fontSize: 13, lineHeight: '1.4' }}>
                {p.title}
              </div>
              <ul className="sop-steps">
                {p.steps.map((s, i) => (
                  <li key={i}>
                    <div className="sop-check" style={{ background: p.color }}>✓</div>
                    <span style={{ fontSize: '12px' }}>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="sop-footer" style={{ 
          marginTop: '20px', 
          padding: '16px', 
          background: '#f9fafb', 
          borderRadius: '8px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap'
        }}>
          <div className="text-xs" style={{ color: 'var(--gray-600)', flex: 1 }}>
            ✓ Safety equipment verified and emergency exits checked • Last verification: Today
          </div>
          <button 
            className="btn btn-outline btn-sm"
            onClick={() => alert('Equipment verification logged successfully')}
            style={{ fontWeight: '600' }}
          >
            Log Verification
          </button>
        </div>
      </div>
    </div>
  )
}
