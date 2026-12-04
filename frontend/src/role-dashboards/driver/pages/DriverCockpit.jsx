import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, MapPin, AlertTriangle, RefreshCw, Play, Square,
  CheckCircle, Clock, Fuel, Wrench, AlertCircle, Truck, Route,
  UserCheck, Calendar, ArrowRight, TrendingUp, X, Plus, List, Navigation
} from 'lucide-react';
import { apiGet, apiPost } from '../../../api.js';
import { useGPSTracking } from '../hooks/useGPSTracking.js';
import GPSStatusIndicator from '../components/GPSStatusIndicator.jsx';
import './DriverCockpit.css';

export default function DriverCockpit() {
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboardData, setDashboardData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [showStartModal, setShowStartModal] = useState(false);
  const [startingTrip, setStartingTrip] = useState(false);
  const [recentTrips, setRecentTrips] = useState([]);

  // Get user from sessionStorage
  const user = JSON.parse(
    sessionStorage.getItem("sms_authenticated_user") || "{}"
  );

  // GPS tracking
  const activeTrip = dashboardData?.activeTrip || null;
  const { gpsStatus, gpsError, currentLocation, lastUpdate } = useGPSTracking(activeTrip);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');

    try {
      const [dashData, profileData] = await Promise.all([
        apiGet('/driver/dashboard'),
        apiGet('/driver/profile'),
      ]);

      setDashboardData(dashData.data || dashData);
      setProfile(profileData.data || profileData);
      
      // Load recent trips if available
      if (dashData.data?.recentTrips || dashData.recentTrips) {
        setRecentTrips(dashData.data?.recentTrips || dashData.recentTrips || []);
      }
    } catch (err) {
      console.error('Error loading dashboard:', err);
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleStartTrip = async () => {
    if (!profile?.assignedRoute) {
      setError('No route assigned');
      return;
    }

    setStartingTrip(true);
    setError('');

    try {
      await apiPost('/driver/trips/start', {
        routeName: profile.assignedRoute.routeName,
        routeId: profile.assignedRoute.id,
      });

      setShowStartModal(false);
      await loadDashboard();
    } catch (err) {
      console.error('Error starting trip:', err);
      setError(err.message || 'Failed to start trip');
    } finally {
      setStartingTrip(false);
    }
  };

  const handleEndTrip = () => {
    if (dashboardData?.activeTrip?.id) {
      navigate(`/trip-end/${dashboardData.activeTrip.id}`);
    }
  };

  if (loading) {
    return (
      <>
        <section className="platform-page-intro">
          <div>
            <h2>Welcome back, Driver!</h2>
            <p>Loading your dashboard...</p>
          </div>
        </section>

        {/* Skeleton KPI Cards */}
        <section className="superadmin-overview superadmin-kpis">
          <article className="skeleton-loading">
            <Users />
            <span>Assigned Students</span>
            <strong className="skeleton-text">--</strong>
            <small>Total on route</small>
          </article>

          <article className="skeleton-loading">
            <UserCheck />
            <span>Picked Up Today</span>
            <strong className="skeleton-text">--</strong>
            <small>Loading data</small>
          </article>

          <article className="skeleton-loading">
            <CheckCircle />
            <span>Completed Trips</span>
            <strong className="skeleton-text">--</strong>
            <small>Scheduled trips</small>
          </article>

          <article className="skeleton-loading">
            <TrendingUp />
            <span>Dropped Off</span>
            <strong className="skeleton-text">--</strong>
            <small>Safe delivery</small>
          </article>
        </section>

        {/* Skeleton Panel */}
        <section className="superadmin-panel skeleton-loading">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <Navigation size={19} /> Loading Route Information...
              </h2>
              <p>Please wait</p>
            </div>
          </div>
          <div className="skeleton-row">
            <div className="skeleton-icon"></div>
            <div className="skeleton-content">
              <div className="skeleton-line skeleton-line-title"></div>
              <div className="skeleton-line skeleton-line-subtitle"></div>
            </div>
          </div>
        </section>
      </>
    );
  }

  if (error && !dashboardData) {
    return (
      <div className="superadmin-empty">
        <AlertTriangle size={20} />
        <p>Failed to load dashboard. {error}</p>
        <button onClick={loadDashboard}>Retry</button>
      </div>
    );
  }

  // No assignment
  if (!dashboardData?.hasAssignment) {
    return (
      <div className="superadmin-empty">
        <AlertCircle size={48} />
        <h2 style={{ fontSize: '18px', marginBottom: '8px' }}>No Route Assigned</h2>
        <p>{dashboardData?.message || 'Please contact administration to get a route assignment.'}</p>
      </div>
    );
  }

  const stats = dashboardData.todayStats || {};
  // activeTrip already declared at line 23 for GPS tracking
  const driverInfo = profile?.driver || {};
  const assignedBus = profile?.assignedBus || {};
  const assignedRoute = profile?.assignedRoute || {};

  return (
    <>
      {/* Error/Success Messages */}
      {error && (
        <div className="superadmin-error" role="status">
          {error}
          <button onClick={() => setError('')}>
            <AlertTriangle size={15} />
          </button>
        </div>
      )}

      {/* Page Intro */}
      <section className="platform-page-intro">
        <div>
          <h2>Welcome back, {driverInfo.name || 'Driver'}!</h2>
          <p>Your transport dashboard at a glance. Manage trips, track routes, and ensure safe student transport.</p>
        </div>
        {!activeTrip ? (
          <button className="director-submit" onClick={() => setShowStartModal(true)}>
            <Play size={16} /> Start New Trip
          </button>
        ) : (
          <button className="director-submit" style={{ background: '#e53e3e' }} onClick={handleEndTrip}>
            <Square size={16} /> End Active Trip
          </button>
        )}
      </section>

      {/* KPI Overview */}
      <section className="superadmin-overview superadmin-kpis">
        <article>
          <Users />
          <span>Assigned Students</span>
          <strong>{stats.assignedStudents || 0}</strong>
          <small>Total on route</small>
        </article>

        <article>
          <UserCheck />
          <span>Picked Up Today</span>
          <strong className="text-success">{stats.pickedUpStudents || 0}</strong>
          <small>{stats.remainingStudents || 0} remaining</small>
        </article>

        <article>
          <CheckCircle />
          <span>Completed Trips</span>
          <strong>{stats.completedTrips || 0}</strong>
          <small>of {stats.totalTrips || 0} scheduled</small>
        </article>

        <article>
          <TrendingUp />
          <span>Dropped Off</span>
          <strong>{stats.droppedOffStudents || 0}</strong>
          <small>Safe delivery</small>
        </article>
      </section>

      {/* Active Trip Panel */}
      {activeTrip && (
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <Truck size={19} /> Active Trip in Progress
              </h2>
              <p>Trip started at {new Date(activeTrip.startTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} • {activeTrip.routeName}</p>
            </div>
            <span className="superadmin-count" style={{ background: '#d1fae5', color: '#065f46' }}>● Live</span>
          </div>
          <GPSStatusIndicator 
            gpsStatus={gpsStatus} 
            gpsError={gpsError} 
            lastUpdate={lastUpdate}
          />
          <div style={{ marginTop: '16px', display: 'flex', gap: '10px' }}>
            <button className="director-submit" style={{ background: '#fff', color: '#374151', border: '1px solid #d1d5db' }} onClick={() => navigate('/driver/dashboard/route-waypoints')}>
              <MapPin size={14} /> View Route
            </button>
            <button className="director-submit" style={{ background: '#e53e3e' }} onClick={handleEndTrip}>
              <Square size={14} /> End Trip
            </button>
          </div>
        </section>
      )}

      {/* Assignment Overview */}
      <div className="platform-overview-grid">
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <Truck size={19} /> Your Assignment
              </h2>
              <p>Vehicle and route details</p>
            </div>
          </div>
          <div className="platform-compact-row">
            <div className="network-school-mark">
              <Truck size={18} />
            </div>
            <div>
              <strong>Bus {assignedBus.busNumber || 'N/A'}</strong>
              <small>{assignedBus.registrationNumber || 'No registration'}</small>
            </div>
          </div>
          <div className="platform-compact-row">
            <div className="network-school-mark">
              <Route size={18} />
            </div>
            <div>
              <strong>Route {assignedRoute.routeNumber || 'N/A'}</strong>
              <small>{assignedRoute.routeName || 'No route assigned'}</small>
            </div>
          </div>
          <div className="platform-compact-row">
            <div className="network-school-mark">
              <MapPin size={18} />
            </div>
            <div>
              <strong>{assignedRoute.pickupPoints?.length || 0} Stops</strong>
              <small>{assignedRoute.distance || '—'} km • {assignedRoute.duration || '—'} min</small>
            </div>
          </div>
        </section>

        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <Calendar size={19} /> Today's Schedule
              </h2>
              <p>Trip completion status</p>
            </div>
          </div>
          <div className="network-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginTop: '16px' }}>
            <article className="network-card" style={{ padding: '20px', textAlign: 'center' }}>
              <div style={{ marginBottom: '8px', fontSize: '11px', color: '#6b7280', fontWeight: '600', textTransform: 'uppercase' }}>Total Trips</div>
              <div style={{ fontSize: '28px', fontWeight: '750', color: '#111827' }}>{stats.totalTrips || 0}</div>
            </article>
            <article className="network-card" style={{ padding: '20px', textAlign: 'center' }}>
              <div style={{ marginBottom: '8px', fontSize: '11px', color: '#6b7280', fontWeight: '600', textTransform: 'uppercase' }}>Completed</div>
              <div style={{ fontSize: '28px', fontWeight: '750', color: '#059669' }}>{stats.completedTrips || 0}</div>
            </article>
            <article className="network-card" style={{ padding: '20px', textAlign: 'center' }}>
              <div style={{ marginBottom: '8px', fontSize: '11px', color: '#6b7280', fontWeight: '600', textTransform: 'uppercase' }}>Remaining</div>
              <div style={{ fontSize: '28px', fontWeight: '750', color: '#d97706' }}>{(stats.totalTrips || 0) - (stats.completedTrips || 0)}</div>
            </article>
          </div>
          {!activeTrip && (
            <button className="director-submit" style={{ marginTop: '16px', width: '100%' }} onClick={() => setShowStartModal(true)}>
              <Play size={14} /> Start Next Trip
            </button>
          )}
        </section>
      </div>

      {/* Route Management Section */}
      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2>
              <Route size={19} /> Route Management
            </h2>
            <p>Create and manage your routes</p>
          </div>
        </div>
        <div className="network-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <button className="network-card" style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }} onClick={() => navigate('/driver/dashboard/create-route')}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(255,255,255,0.2)' }}>
              <Plus size={24} />
            </div>
            <div className="network-school-title" style={{ color: 'white' }}>
              <strong>Create New Route</strong>
              <span style={{ opacity: 0.9 }}>Use GPS to map route</span>
            </div>
            <ArrowRight size={16} style={{ marginLeft: 'auto' }} />
          </button>
          <button className="network-card" style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb' }} onClick={() => navigate('/driver/dashboard/my-routes')}>
            <div className="network-school-mark">
              <List size={20} />
            </div>
            <div className="network-school-title">
              <strong>My Routes</strong>
              <span>View all your routes</span>
            </div>
            <ArrowRight size={16} style={{ marginLeft: 'auto', color: '#2d8e6a' }} />
          </button>
        </div>
      </section>

      {/* Recent Trips */}
      {recentTrips.length > 0 && (
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>Recent Trips</h2>
              <p>Your latest completed trips</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {recentTrips.slice(0, 5).map((trip, idx) => (
              <div key={trip.id || idx} className="platform-compact-row" style={{ padding: '12px 14px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: trip.status === 'COMPLETED' ? '#d1fae5' : '#fef3c7',
                  color: trip.status === 'COMPLETED' ? '#065f46' : '#92400e',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: '700',
                  flexShrink: 0
                }}>
                  {trip.status === 'COMPLETED' ? '✓' : '●'}
                </div>
                <div>
                  <strong>{trip.routeName || 'Trip'}</strong>
                  <small>{new Date(trip.startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</small>
                </div>
                <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                  <b style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#6b7280' }}>
                    <Clock size={12} />
                    {trip.duration || 'N/A'}
                  </b>
                  {trip.studentsTransported && (
                    <small style={{ fontSize: '10px', color: '#9ca3af' }}>{trip.studentsTransported} students</small>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quick Actions */}
      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2>Quick Actions</h2>
            <p>Access frequently used features</p>
          </div>
        </div>
        <div className="network-grid">
          <button className="network-card" style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb' }} onClick={() => navigate('/driver/dashboard/student-roster')}>
            <div className="network-school-mark">
              <Users size={20} />
            </div>
            <div className="network-school-title">
              <strong>Student Roster</strong>
              <span>View assigned students</span>
            </div>
            <ArrowRight size={16} style={{ marginLeft: 'auto', color: '#2d8e6a' }} />
          </button>
          <button className="network-card" style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb' }} onClick={() => navigate('/driver/dashboard/route-waypoints')}>
            <div className="network-school-mark">
              <MapPin size={20} />
            </div>
            <div className="network-school-title">
              <strong>Route & Waypoints</strong>
              <span>View your route details</span>
            </div>
            <ArrowRight size={16} style={{ marginLeft: 'auto', color: '#2d8e6a' }} />
          </button>
          <button className="network-card" style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb' }} onClick={() => navigate('/driver/dashboard/fuel-expense')}>
            <div className="network-school-mark">
              <Fuel size={20} />
            </div>
            <div className="network-school-title">
              <strong>Fuel Expense</strong>
              <span>Submit fuel records</span>
            </div>
            <ArrowRight size={16} style={{ marginLeft: 'auto', color: '#2d8e6a' }} />
          </button>
          <button className="network-card" style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb' }} onClick={() => navigate('/driver/dashboard/breakdown')}>
            <div className="network-school-mark">
              <Wrench size={20} />
            </div>
            <div className="network-school-title">
              <strong>Report Breakdown</strong>
              <span>Log vehicle issues</span>
            </div>
            <ArrowRight size={16} style={{ marginLeft: 'auto', color: '#2d8e6a' }} />
          </button>
          <button className="network-card" style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb' }} onClick={() => navigate('/driver/dashboard/incidents')}>
            <div className="network-school-mark">
              <AlertTriangle size={20} />
            </div>
            <div className="network-school-title">
              <strong>Report Incident</strong>
              <span>Document incidents</span>
            </div>
            <ArrowRight size={16} style={{ marginLeft: 'auto', color: '#2d8e6a' }} />
          </button>
          <button className="network-card" style={{ cursor: 'pointer', transition: 'all 0.2s', border: '1px solid #e5e7eb' }} onClick={() => navigate('/driver/dashboard/fleet-proximity')}>
            <div className="network-school-mark">
              <MapPin size={20} />
            </div>
            <div className="network-school-title">
              <strong>Fleet Proximity</strong>
              <span>View nearby buses</span>
            </div>
            <ArrowRight size={16} style={{ marginLeft: 'auto', color: '#2d8e6a' }} />
          </button>
        </div>
      </section>

      {/* Route Details */}
      {assignedRoute.pickupPoints && assignedRoute.pickupPoints.length > 0 && (
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <MapPin size={19} /> {assignedRoute.routeName}
              </h2>
              <p>{assignedRoute.pickupPoints.length} pickup points • {assignedRoute.totalStudents || 0} students</p>
            </div>
            <button onClick={() => navigate('/driver/dashboard/route-waypoints')}>
              View Full Route
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {assignedRoute.pickupPoints.slice(0, 5).map((point, idx) => (
              <div key={point.id} className="platform-compact-row">
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: '#2d8e6a',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: '700',
                  flexShrink: 0
                }}>
                  {idx + 1}
                </div>
                <div>
                  <strong>{point.name}</strong>
                  <small>{point.address || 'No address'}</small>
                </div>
                {point.estimatedTime && (
                  <b style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}>
                    <Clock size={12} />
                    {point.estimatedTime}
                  </b>
                )}
              </div>
            ))}
            {assignedRoute.pickupPoints.length > 5 && (
              <button
                style={{
                  marginTop: '8px',
                  padding: '8px 14px',
                  background: 'transparent',
                  color: '#6b7280',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
                onClick={() => navigate('/driver/dashboard/route-waypoints')}
              >
                Show {assignedRoute.pickupPoints.length - 5} more stops
              </button>
            )}
          </div>
        </section>
      )}

      {/* Start Trip Modal */}
      {showStartModal && (
        <div className="superadmin-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowStartModal(false); }}>
          <form className="superadmin-modal" style={{ maxWidth: '500px' }}>
            <div className="superadmin-modal-heading">
              <h2>Start New Trip</h2>
              <button type="button" className="superadmin-icon-button" onClick={() => setShowStartModal(false)}>
                <X size={18} />
              </button>
            </div>
            <p style={{ color: '#6b7280', fontSize: '13px', marginBottom: '16px' }}>
              Are you ready to start a trip on <strong>{assignedRoute.routeName}</strong>?
            </p>
            <div style={{ background: '#f9fafb', padding: '14px 16px', borderRadius: '10px', border: '1px solid #e5e7eb', marginBottom: '20px' }}>
              <div style={{ fontSize: '12px', marginBottom: '8px', color: '#374151' }}>
                <strong>Bus:</strong> {assignedBus.busNumber} ({assignedBus.registrationNumber})
              </div>
              <div style={{ fontSize: '12px', marginBottom: '8px', color: '#374151' }}>
                <strong>Route:</strong> {assignedRoute.routeName}
              </div>
              <div style={{ fontSize: '12px', color: '#374151' }}>
                <strong>Stops:</strong> {assignedRoute.pickupPoints?.length || 0} pickup points
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                style={{
                  padding: '10px 18px',
                  background: '#fff',
                  color: '#374151',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
                onClick={() => setShowStartModal(false)}
                disabled={startingTrip}
              >
                Cancel
              </button>
              <button
                type="button"
                className="director-submit"
                onClick={handleStartTrip}
                disabled={startingTrip}
              >
                {startingTrip ? (
                  <>
                    <RefreshCw size={14} className="spin" /> Starting...
                  </>
                ) : (
                  <>
                    <Play size={14} /> Start Trip
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
