import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import {
  Bus, MapPin, Users, Route as RouteIcon, Clock, RefreshCw,
  Navigation, Filter, X, Eye
} from 'lucide-react';
import { apiGet } from '../../../api.js';
import { useTracking } from '../../../context/TrackingContext.jsx';

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom bus icon
const busIcon = L.divIcon({
  className: '',
  html: `<div style="background:#dc2626;width:36px;height:36px;border-radius:50%;border:3px solid white;box-shadow:0 4px 12px rgba(220,38,38,0.6);display:flex;align-items:center;justify-content:center;font-size:20px;">🚌</div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

export default function SchoolTransport() {
  const [routes, setRoutes] = useState([]);
  const [activeTrips, setActiveTrips] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [mapCenter, setMapCenter] = useState([12.9716, 77.5946]);
  const [mapZoom, setMapZoom] = useState(12);

  const { busLocations, watchTrip, connected, activateTracking, deactivateTracking } = useTracking();

  // Activate tracking when component mounts
  useEffect(() => {
    activateTracking();
    return () => deactivateTracking();
  }, [activateTracking, deactivateTracking]);

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  // Watch all active trips
  useEffect(() => {
    activeTrips.forEach((trip) => {
      if (trip.id) {
        watchTrip(trip.id);
      }
    });
  }, [activeTrips, watchTrip]);

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const [routesRes, tripsRes] = await Promise.all([
        apiGet('/teacher/transport/routes'),
        apiGet('/teacher/transport/active-trips'),
      ]);

      let routesData = routesRes.routes || [];
      if (statusFilter) {
        routesData = routesData.filter((r) => r.status === statusFilter);
      }

      setRoutes(routesData);
      setActiveTrips(tripsRes.trips || []);

      // Center map on first active trip if available
      if (tripsRes.trips && tripsRes.trips.length > 0 && tripsRes.trips[0].currentLatitude) {
        setMapCenter([tripsRes.trips[0].currentLatitude, tripsRes.trips[0].currentLongitude]);
        setMapZoom(13);
      }
    } catch (err) {
      setError(err.message || 'Failed to load transport data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewRoute = (route) => {
    setSelectedRoute(route);
    setShowRouteModal(true);
  };

  // Merge live locations with trip data
  const tripsWithLiveLocation = activeTrips.map((trip) => {
    const liveLocation = busLocations[trip.id];
    return {
      ...trip,
      currentLatitude: liveLocation?.latitude || trip.currentLatitude,
      currentLongitude: liveLocation?.longitude || trip.currentLongitude,
      lastLocationUpdate: liveLocation?.timestamp || trip.lastLocationUpdate,
      isLive: !!liveLocation,
    };
  });

  const activeRoutesCount = routes.filter((r) => r.status === 'APPROVED' || r.status === 'ACTIVE').length;
  const totalStudents = routes.reduce((sum, r) => sum + (r.assignedStudentsCount || 0), 0);

  return (
    <>
      {/* Error Message */}
      {error && (
        <div className="superadmin-error">
          {error}
          <button onClick={() => setError('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Page Intro */}
      <section className="platform-page-intro">
        <div>
          <h2>School Transport</h2>
          <p>View school transport routes and track active buses in real-time (Read-only access).</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              background: connected ? '#d1fae5' : '#fee2e2',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: '600',
              color: connected ? '#065f46' : '#991b1b',
            }}
          >
            <div
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: connected ? '#16a34a' : '#dc2626',
              }}
            />
            {connected ? 'Connected' : 'Disconnected'}
          </div>
          <button
            onClick={loadData}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              background: 'white',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: '600',
              color: '#374151',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Refresh
          </button>
        </div>
      </section>

      {/* Stats Overview */}
      <section className="superadmin-overview superadmin-kpis">
        <article>
          <RouteIcon />
          <span>Total Routes</span>
          <strong>{routes.length}</strong>
          <small>School routes</small>
        </article>

        <article>
          <Bus />
          <span>Active Routes</span>
          <strong className="text-success">{activeRoutesCount}</strong>
          <small>Currently operational</small>
        </article>

        <article>
          <Navigation />
          <span>Active Trips</span>
          <strong className="text-warning">{activeTrips.length}</strong>
          <small>Buses in motion</small>
        </article>

        <article>
          <Users />
          <span>Students</span>
          <strong>{totalStudents}</strong>
          <small>Using transport</small>
        </article>
      </section>

      {/* Live Map */}
      {activeTrips.length > 0 && (
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <Navigation size={19} /> Live Bus Tracking
              </h2>
              <p>{activeTrips.length} active buses on the road</p>
            </div>
          </div>

          <div
            style={{
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid #e5e7eb',
              height: '450px',
            }}
          >
            <MapContainer center={mapCenter} zoom={mapZoom} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap contributors'
              />

              {tripsWithLiveLocation
                .filter((trip) => trip.currentLatitude && trip.currentLongitude)
                .map((trip) => (
                  <Marker
                    key={trip.id}
                    position={[trip.currentLatitude, trip.currentLongitude]}
                    icon={busIcon}
                  >
                    <Popup>
                      <div style={{ padding: '4px' }}>
                        <strong style={{ fontSize: '14px' }}>🚌 {trip.busNumber}</strong>
                        <br />
                        <span style={{ fontSize: '12px', color: '#666' }}>{trip.routeName}</span>
                        <br />
                        {trip.isLive && (
                          <>
                            <span style={{ fontSize: '11px', color: '#16a34a', fontWeight: '600' }}>
                              ● LIVE
                            </span>
                            <br />
                          </>
                        )}
                        <span style={{ fontSize: '11px', color: '#999' }}>
                          Last update: {new Date(trip.lastLocationUpdate).toLocaleTimeString()}
                        </span>
                      </div>
                    </Popup>
                  </Marker>
                ))}
            </MapContainer>
          </div>
        </section>
      )}

      {/* Routes List */}
      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2>
              <RouteIcon size={19} /> School Routes
            </h2>
            <p>All transport routes (Read-only)</p>
          </div>
        </div>

        {/* Filter */}
        <div style={{ marginBottom: '20px', display: 'flex', gap: '12px', alignItems: 'center' }}>
          <Filter size={14} style={{ color: '#6b7280' }} />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              cursor: 'pointer',
            }}
          >
            <option value="">All Status</option>
            <option value="APPROVED">Approved</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
          </select>
          {statusFilter && (
            <button
              onClick={() => setStatusFilter('')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                background: 'white',
                color: '#6b7280',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              <X size={14} />
              Clear
            </button>
          )}
        </div>

        {loading && <div className="superadmin-loading">Loading routes...</div>}

        {!loading && routes.length === 0 && (
          <div className="superadmin-empty">
            <RouteIcon size={32} style={{ color: '#d1d5db', marginBottom: '8px' }} />
            <p>{statusFilter ? 'No routes found with this status' : 'No routes available'}</p>
          </div>
        )}

        {!loading && routes.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {routes.map((route) => (
              <div
                key={route.id}
                style={{
                  padding: '16px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  background: 'white',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      background: '#f3f4f6',
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <RouteIcon size={24} style={{ color: '#6b7280' }} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                      <strong style={{ fontSize: '16px', color: '#1f2937' }}>{route.routeName}</strong>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: '600',
                          background:
                            route.status === 'ACTIVE' || route.status === 'APPROVED'
                              ? '#d1fae5'
                              : route.status === 'PENDING_APPROVAL'
                              ? '#dbeafe'
                              : '#f3f4f6',
                          color:
                            route.status === 'ACTIVE' || route.status === 'APPROVED'
                              ? '#065f46'
                              : route.status === 'PENDING_APPROVAL'
                              ? '#1e40af'
                              : '#6b7280',
                        }}
                      >
                        {route.status}
                      </span>
                    </div>

                    <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px' }}>
                      Route Number: <strong style={{ color: '#374151' }}>{route.routeNumber}</strong>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: '16px',
                        fontSize: '12px',
                        color: '#6b7280',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <MapPin size={14} />
                        <span>{route.pickupPointCount || 0} pickup points</span>
                      </div>
                      {route.assignedStudentsCount > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Users size={14} />
                          <span>{route.assignedStudentsCount} students</span>
                        </div>
                      )}
                      {route.driverName && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Bus size={14} />
                          <span>{route.driverName}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleViewRoute(route)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      background: 'white',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#374151',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <Eye size={14} />
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Route Details Modal */}
      {showRouteModal && selectedRoute && (
        <div
          className="superadmin-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowRouteModal(false);
          }}
        >
          <div className="superadmin-modal" style={{ maxWidth: '700px' }}>
            <div className="superadmin-modal-heading">
              <h2>{selectedRoute.routeName}</h2>
              <button
                type="button"
                className="superadmin-icon-button"
                onClick={() => setShowRouteModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <span
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: '600',
                    background:
                      selectedRoute.status === 'ACTIVE' || selectedRoute.status === 'APPROVED'
                        ? '#d1fae5'
                        : '#dbeafe',
                    color:
                      selectedRoute.status === 'ACTIVE' || selectedRoute.status === 'APPROVED'
                        ? '#065f46'
                        : '#1e40af',
                  }}
                >
                  {selectedRoute.status}
                </span>
                <span style={{ fontSize: '13px', color: '#6b7280' }}>
                  Route Number: <strong>{selectedRoute.routeNumber}</strong>
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '12px',
                  marginBottom: '16px',
                }}
              >
                <div style={{ padding: '12px', background: '#f9fafb', borderRadius: '8px' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>
                    Pickup Points
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>
                    {selectedRoute.pickupPointCount || 0}
                  </div>
                </div>
                <div style={{ padding: '12px', background: '#f9fafb', borderRadius: '8px' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>
                    Students
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>
                    {selectedRoute.assignedStudentsCount || 0}
                  </div>
                </div>
              </div>

              {selectedRoute.description && (
                <div
                  style={{
                    padding: '12px',
                    background: '#f9fafb',
                    borderRadius: '8px',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                    Description
                  </div>
                  <div style={{ fontSize: '13px', color: '#6b7280' }}>{selectedRoute.description}</div>
                </div>
              )}

              {selectedRoute.driverName && (
                <div
                  style={{
                    padding: '12px',
                    background: '#f9fafb',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <Bus size={20} style={{ color: '#6b7280' }} />
                  <div>
                    <div style={{ fontSize: '11px', color: '#6b7280' }}>Driver</div>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                      {selectedRoute.driverName}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowRouteModal(false)}
                style={{
                  padding: '10px 18px',
                  background: 'white',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#374151',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
