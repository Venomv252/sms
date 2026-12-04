import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, ArrowLeft, RefreshCw, AlertTriangle, Navigation, Users, Clock, Radio, Gauge
} from 'lucide-react';
import { apiGet } from '../../../api.js';
import './RouteWaypoints.css';

export default function FleetProximity() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await apiGet('/driver/profile');
      setProfile(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="route-page">
        <div className="card" style={{ padding: '60px 40px', textAlign: 'center' }}>
          <RefreshCw size={32} className="spin" style={{ margin: '0 auto 16px', color: 'var(--primary)' }} />
          <div style={{ fontSize: '16px', color: 'var(--gray-600)', marginBottom: '8px', fontWeight: '600' }}>
            Loading Fleet Data
          </div>
          <div style={{ fontSize: '13px', color: 'var(--gray-500)' }}>
            Connecting to live tracking system...
          </div>
        </div>
      </div>
    );
  }

  const driverInfo = profile?.driver || {};
  const assignedBus = profile?.assignedBus || {};

  return (
    <div className="route-page">
      {/* Header */}
      <div className="card" style={{ 
        padding: '20px 24px', 
        marginBottom: '20px',
        background: 'linear-gradient(to right, #ffffff 0%, #f9fafb 100%)',
        borderBottom: '2px solid #f3f4f6'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/')}
              style={{ 
                padding: '8px',
                borderRadius: '8px',
                transition: 'all 0.2s',
                background: 'white',
                border: '1px solid #e5e7eb'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f3f4f6';
                e.currentTarget.style.transform = 'translateX(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.transform = 'translateX(0)';
              }}
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: '800', margin: 0, color: '#111827' }}>
                  Fleet Proximity
                </h1>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 8px',
                  background: '#d1fae5',
                  color: '#065f46',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: '700'
                }}>
                  <div style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: '#10b981',
                    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                  }} />
                  LIVE
                </span>
              </div>
              <div style={{ fontSize: '13px', color: 'var(--gray-600)' }}>
                Real-time fleet locations and nearby bus tracking
              </div>
            </div>
          </div>
          <button 
            className="btn btn-outline btn-sm" 
            onClick={loadData}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '8px',
              fontWeight: '600',
              transition: 'all 0.2s'
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="card" style={{
          padding: '14px 18px',
          background: '#fef2f2',
          border: '1px solid #fecaca',
          borderLeft: '4px solid #ef4444',
          marginBottom: '20px',
          animation: 'slideDown 0.3s ease-out'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px', color: '#991b1b' }}>
            <AlertTriangle size={18} />
            <span style={{ flex: 1, fontWeight: '500' }}>{error}</span>
            <button
              onClick={() => setError('')}
              style={{ 
                background: 'none', 
                border: 'none', 
                cursor: 'pointer', 
                fontSize: '20px',
                color: '#991b1b',
                lineHeight: 1,
                padding: '4px',
                borderRadius: '4px',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#fee2e2'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Your Bus Info Card */}
      <div className="card" style={{ 
        marginBottom: '20px', 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
        color: '#fff',
        border: 'none',
        boxShadow: '0 10px 25px rgba(102, 126, 234, 0.3)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Decorative background elements */}
        <div style={{
          position: 'absolute',
          top: '-50px',
          right: '-50px',
          width: '200px',
          height: '200px',
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.1)',
          pointerEvents: 'none'
        }} />
        <div style={{
          position: 'absolute',
          bottom: '-30px',
          left: '-30px',
          width: '150px',
          height: '150px',
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.08)',
          pointerEvents: 'none'
        }} />
        
        <div style={{ padding: '24px', position: 'relative', zIndex: 1 }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            fontSize: '11px', 
            opacity: 0.9, 
            marginBottom: '12px', 
            textTransform: 'uppercase', 
            fontWeight: '700',
            letterSpacing: '0.5px'
          }}>
            <Radio size={12} />
            Your Bus
          </div>
          <div style={{ fontSize: '32px', fontWeight: '800', marginBottom: '8px', letterSpacing: '-0.5px' }}>
            {assignedBus.busNumber || 'Not Assigned'}
          </div>
          {assignedBus.registrationNumber && (
            <div style={{ 
              fontSize: '15px', 
              opacity: 0.95, 
              marginBottom: '16px',
              fontWeight: '500',
              letterSpacing: '0.3px'
            }}>
              {assignedBus.registrationNumber}
            </div>
          )}
          <div style={{ 
            display: 'flex', 
            gap: '20px', 
            fontSize: '13px', 
            opacity: 0.95,
            flexWrap: 'wrap'
          }}>
            {assignedBus.capacity && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '6px',
                padding: '6px 12px',
                background: 'rgba(255, 255, 255, 0.15)',
                borderRadius: '8px',
                fontWeight: '600'
              }}>
                <Users size={14} />
                Capacity: {assignedBus.capacity}
              </div>
            )}
            {driverInfo.name && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '6px',
                padding: '6px 12px',
                background: 'rgba(255, 255, 255, 0.15)',
                borderRadius: '8px',
                fontWeight: '600'
              }}>
                <Gauge size={14} />
                Driver: {driverInfo.name}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Map Card */}
      <div className="card" style={{ marginBottom: '20px', padding: 0, overflow: 'hidden' }}>
        <div style={{
          height: '450px',
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Animated background elements */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.2) 0%, transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.15) 0%, transparent 50%), radial-gradient(circle at 50% 50%, rgba(255,255,255,0.1) 0%, transparent 60%)',
            pointerEvents: 'none',
            animation: 'float 10s ease-in-out infinite'
          }} />
          
          <div style={{ textAlign: 'center', zIndex: 1, maxWidth: '500px', padding: '20px' }}>
            <div style={{
              width: '80px',
              height: '80px',
              margin: '0 auto 20px',
              background: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backdropFilter: 'blur(10px)',
              animation: 'bounce 2s ease-in-out infinite'
            }}>
              <Navigation size={40} style={{ opacity: 0.95 }} />
            </div>
            <div style={{ fontSize: '24px', fontWeight: '700', marginBottom: '12px', letterSpacing: '-0.5px' }}>
              Live Fleet Map
            </div>
            <div style={{ fontSize: '14px', opacity: 0.95, lineHeight: '1.6', marginBottom: '12px' }}>
              Real-time bus locations will be displayed here using WebSocket updates and MapLibre GL JS
            </div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              background: 'rgba(255, 255, 255, 0.15)',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: '600',
              backdropFilter: 'blur(10px)'
            }}>
              <div style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: 'white',
                animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
              }} />
              Shows active buses with live GPS tracking
            </div>
          </div>
        </div>
      </div>

      {/* Fleet Information Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '20px' }}>
        {[
          { icon: MapPin, title: 'Live Locations', desc: 'Track all active buses in real-time', color: '#3b82f6' },
          { icon: Users, title: 'Distance Tracking', desc: 'Find nearest fleet vehicles', color: '#8b5cf6' },
          { icon: Radio, title: 'Route Coverage', desc: 'View backup availability', color: '#10b981' },
          { icon: AlertTriangle, title: 'Emergency Contact', desc: 'Reach nearby drivers instantly', color: '#f59e0b' }
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <div 
              key={idx}
              className="card" 
              style={{
                padding: '20px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: 'pointer',
                borderLeft: `4px solid ${item.color}`
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '';
              }}
            >
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: `${item.color}15`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '12px'
              }}>
                <Icon size={24} style={{ color: item.color }} />
              </div>
              <div style={{ fontSize: '15px', fontWeight: '700', marginBottom: '4px', color: '#111827' }}>
                {item.title}
              </div>
              <div style={{ fontSize: '13px', color: 'var(--gray-600)', lineHeight: '1.5' }}>
                {item.desc}
              </div>
            </div>
          );
        })}
      </div>

      {/* Features List */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ padding: '20px' }}>
          <div style={{ 
            fontSize: '16px', 
            fontWeight: '700', 
            marginBottom: '16px',
            color: '#111827',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Navigation size={18} style={{ color: 'var(--primary)' }} />
            Fleet Tracking Features
          </div>
          <div style={{ 
            display: 'grid',
            gap: '12px',
            fontSize: '13px',
            lineHeight: '1.8',
            color: 'var(--gray-700)'
          }}>
            {[
              'Live locations of all active buses on interactive map',
              'Real-time distance calculation to nearest fleet vehicles',
              'Route coverage visualization and backup availability',
              'Emergency contact system for nearby drivers',
              'WebSocket-powered GPS tracking with sub-second updates',
              'Historical route replay and playback features'
            ].map((feature, idx) => (
              <div 
                key={idx}
                style={{ 
                  display: 'flex', 
                  alignItems: 'flex-start', 
                  gap: '12px',
                  padding: '12px',
                  background: '#f9fafb',
                  borderRadius: '8px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#f3f4f6'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#f9fafb'}
              >
                <div style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: 'var(--primary)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: '700',
                  flexShrink: 0
                }}>
                  {idx + 1}
                </div>
                <span style={{ fontWeight: '500' }}>{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Implementation Info */}
      <div className="card" style={{
        background: 'linear-gradient(135deg, #e0f2fe 0%, #dbeafe 100%)',
        border: '1px solid #3b82f6',
        boxShadow: '0 2px 8px rgba(59, 130, 246, 0.1)'
      }}>
        <div style={{ padding: '16px 20px' }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'flex-start', 
            gap: '12px',
            fontSize: '13px', 
            color: '#1e40af',
            lineHeight: '1.7'
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: '#3b82f6',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Navigation size={16} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: '700', marginBottom: '6px', fontSize: '14px' }}>
                Advanced Map Integration
              </div>
              <div style={{ fontWeight: '500' }}>
                This page will integrate <strong>MapLibre GL JS</strong> with <strong>OpenFreeMap</strong> tiles for interactive mapping.
                Live bus locations will be received via <strong>WebSocket</strong> connections and displayed with custom animated markers.
                Click events on bus markers will show driver info, route details, and real-time distance calculations.
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        @keyframes float {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-10px) rotate(5deg);
          }
        }

        @keyframes bounce {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-10px);
          }
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
