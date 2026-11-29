import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle } from 'react-leaflet';
import L from 'leaflet';
import {
  Bus, MapPin, User, Phone, Clock, Bell, CheckCircle, Navigation,
  AlertCircle, RefreshCw, X, ChevronDown
} from 'lucide-react';
import { apiGet, apiPatch } from '../../../api.js';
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
  html: `<div style="background:#dc2626;width:40px;height:40px;border-radius:50%;border:4px solid white;box-shadow:0 4px 16px rgba(220,38,38,0.6);display:flex;align-items:center;justify-content:center;font-size:22px;">🚌</div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

// Pickup point icon
const pickupIcon = L.divIcon({
  className: '',
  html: `<div style="background:#7c3aed;width:36px;height:36px;border-radius:50%;border:4px solid white;box-shadow:0 2px 12px rgba(124,58,237,0.5);display:flex;align-items:center;justify-content:center;font-size:18px;">📍</div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

// Haversine distance calculation (in meters)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth's radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function ChildTransport() {
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [transportData, setTransportData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mapCenter, setMapCenter] = useState([12.9716, 77.5946]);
  const [mapZoom, setMapZoom] = useState(13);

  const { busLocations, watchTrip, connected, activateTracking, deactivateTracking } = useTracking();

  // Activate tracking when component mounts
  useEffect(() => {
    activateTracking();
    return () => deactivateTracking();
  }, [activateTracking, deactivateTracking]);

  // Load children list
  useEffect(() => {
    loadChildren();
  }, []);

  // Load transport data when child is selected
  useEffect(() => {
    if (selectedChildId) {
      loadTransportData(selectedChildId);
      loadNotifications(selectedChildId);
    }
  }, [selectedChildId]);

  // Watch trip via WebSocket when transport data is available
  useEffect(() => {
    if (transportData?.activeTrip?.id) {
      watchTrip(transportData.activeTrip.id);
    }
  }, [transportData?.activeTrip?.id, watchTrip]);

  const loadChildren = async () => {
    setLoading(true);
    try {
      const data = await apiGet('/parent/children');
      setChildren(data.children || []);
      
      // Auto-select first child if available
      if (data.children && data.children.length > 0) {
        setSelectedChildId(data.children[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load children');
    } finally {
      setLoading(false);
    }
  };

  const loadTransportData = async (studentId) => {
    setLoading(true);
    setError('');
    
    try {
      const data = await apiGet(`/parent/transport/${studentId}`);
      setTransportData(data.data);
      
      // Center map on pickup point or bus location
      if (data.data?.activeTrip?.currentLatitude) {
        setMapCenter([data.data.activeTrip.currentLatitude, data.data.activeTrip.currentLongitude]);
        setMapZoom(15);
      } else if (data.data?.assignedPickupPoint) {
        setMapCenter([
          data.data.assignedPickupPoint.latitude,
          data.data.assignedPickupPoint.longitude,
        ]);
        setMapZoom(14);
      }
    } catch (err) {
      setError(err.message || 'Failed to load transport data');
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async (studentId) => {
    try {
      const data = await apiGet(`/parent/transport/${studentId}/notifications?limit=20`);
      setNotifications(data.notifications || []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await apiPatch(`/notifications/${notificationId}/read`, {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  if (loading && !transportData) {
    return (
      <div className="superadmin-loading">
        <RefreshCw size={20} className="spin" /> Loading transport information...
      </div>
    );
  }

  if (!children || children.length === 0) {
    return (
      <div className="superadmin-empty">
        <User size={48} style={{ color: '#d1d5db' }} />
        <h3>No Children Found</h3>
        <p>No child records are linked to your account.</p>
      </div>
    );
  }

  const selectedChild = children.find((c) => c.id === selectedChildId);
  const hasTransport = transportData?.hasTransport;
  const activeTrip = transportData?.activeTrip;
  
  // Get live location from WebSocket or fallback to API data
  const liveBusLocation = activeTrip?.id && busLocations[activeTrip.id]
    ? busLocations[activeTrip.id]
    : activeTrip?.currentLatitude
    ? {
        latitude: activeTrip.currentLatitude,
        longitude: activeTrip.currentLongitude,
        timestamp: activeTrip.lastLocationUpdate,
      }
    : null;

  // Calculate distance to pickup point
  let distanceToPickup = null;
  if (liveBusLocation && transportData?.assignedPickupPoint) {
    distanceToPickup = calculateDistance(
      liveBusLocation.latitude,
      liveBusLocation.longitude,
      transportData.assignedPickupPoint.latitude,
      transportData.assignedPickupPoint.longitude
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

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
          <h2>Child Transport</h2>
          <p>Track your child's school bus in real-time and manage transport notifications.</p>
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
        </div>
      </section>

      {/* Child Selector */}
      {children.length > 1 && (
        <section className="superadmin-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <User size={18} style={{ color: '#6b7280' }} />
            <span style={{ fontSize: '14px', fontWeight: '600', color: '#374151' }}>
              Select Child:
            </span>
            <div style={{ position: 'relative', flex: '1', maxWidth: '400px' }}>
              <select
                value={selectedChildId || ''}
                onChange={(e) => setSelectedChildId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 36px 10px 14px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#1f2937',
                  appearance: 'none',
                  cursor: 'pointer',
                }}
              >
                {children.map((child) => (
                  <option key={child.id} value={child.id}>
                    {child.name} - Grade {child.grade} {child.section}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={18}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none',
                  color: '#6b7280',
                }}
              />
            </div>
          </div>
        </section>
      )}

      {!hasTransport && (
        <div className="superadmin-empty">
          <Bus size={48} style={{ color: '#d1d5db' }} />
          <h3>No Transport Assigned</h3>
          <p>
            {selectedChild?.name} is not currently assigned to any school transport route.
          </p>
          <small style={{ color: '#9ca3af', marginTop: '8px' }}>
            Please contact the school administration if transport is required.
          </small>
        </div>
      )}

      {hasTransport && (
        <>
          {/* Live Tracking Status */}
          {activeTrip && (
            <section className="superadmin-panel">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'between', gap: '16px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        background: '#dcfce7',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '24px',
                      }}
                    >
                      🚌
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#16a34a', fontWeight: '600', marginBottom: '2px' }}>
                        ● TRIP IN PROGRESS
                      </div>
                      <div style={{ fontSize: '16px', fontWeight: '700', color: '#1f2937' }}>
                        Bus is on the way
                      </div>
                    </div>
                  </div>
                  {distanceToPickup !== null && (
                    <div
                      style={{
                        marginTop: '12px',
                        padding: '12px 16px',
                        background: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        borderRadius: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <Navigation size={16} style={{ color: '#16a34a' }} />
                        <strong style={{ fontSize: '14px', color: '#16a34a' }}>
                          {distanceToPickup < 1000
                            ? `${Math.round(distanceToPickup)} meters away`
                            : `${(distanceToPickup / 1000).toFixed(1)} km away`}
                        </strong>
                      </div>
                      <div style={{ fontSize: '12px', color: '#15803d' }}>
                        From {transportData?.assignedPickupPoint?.name}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Map View */}
          <section className="superadmin-panel">
            <div className="superadmin-section-title">
              <div>
                <h2>
                  <MapPin size={19} /> Live Location
                </h2>
                <p>
                  {activeTrip
                    ? 'Real-time bus tracking with pickup point'
                    : 'Your assigned route and pickup point'}
                </p>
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

                {/* Live bus location */}
                {liveBusLocation && (
                  <>
                    <Marker
                      position={[liveBusLocation.latitude, liveBusLocation.longitude]}
                      icon={busIcon}
                    >
                      <Popup>
                        <div style={{ padding: '4px' }}>
                          <strong style={{ fontSize: '14px' }}>🚌 School Bus</strong>
                          <br />
                          <span style={{ fontSize: '12px', color: '#666' }}>
                            {transportData?.route?.routeName}
                          </span>
                          <br />
                          <span style={{ fontSize: '11px', color: '#16a34a', fontWeight: '600' }}>
                            ● LIVE
                          </span>
                        </div>
                      </Popup>
                    </Marker>

                    {/* Circle around bus (500m radius) */}
                    <Circle
                      center={[liveBusLocation.latitude, liveBusLocation.longitude]}
                      radius={500}
                      pathOptions={{ color: '#dc2626', fillColor: '#dc2626', fillOpacity: 0.1, weight: 2 }}
                    />
                  </>
                )}

                {/* Assigned pickup point */}
                {transportData?.assignedPickupPoint && (
                  <Marker
                    position={[
                      transportData.assignedPickupPoint.latitude,
                      transportData.assignedPickupPoint.longitude,
                    ]}
                    icon={pickupIcon}
                  >
                    <Popup>
                      <div style={{ padding: '4px' }}>
                        <strong style={{ fontSize: '14px' }}>
                          📍 {transportData.assignedPickupPoint.name}
                        </strong>
                        <br />
                        {transportData.assignedPickupPoint.address && (
                          <>
                            <span style={{ fontSize: '12px', color: '#666' }}>
                              {transportData.assignedPickupPoint.address}
                            </span>
                            <br />
                          </>
                        )}
                        {transportData.assignedPickupPoint.estimatedTime && (
                          <span style={{ fontSize: '11px', color: '#7c3aed', fontWeight: '600' }}>
                            ETA: {transportData.assignedPickupPoint.estimatedTime}
                          </span>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                )}

                {/* Line connecting bus to pickup point */}
                {liveBusLocation && transportData?.assignedPickupPoint && (
                  <Polyline
                    positions={[
                      [liveBusLocation.latitude, liveBusLocation.longitude],
                      [
                        transportData.assignedPickupPoint.latitude,
                        transportData.assignedPickupPoint.longitude,
                      ],
                    ]}
                    color="#7c3aed"
                    weight={3}
                    opacity={0.6}
                    dashArray="10, 10"
                  />
                )}
              </MapContainer>
            </div>
          </section>

          {/* Transport Details */}
          <div className="platform-overview-grid">
            <section className="superadmin-panel">
              <div className="superadmin-section-title">
                <div>
                  <h2>Transport Details</h2>
                  <p>Route and driver information</p>
                </div>
              </div>

              {transportData?.route && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="platform-compact-row">
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        background: '#f3f4f6',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Bus size={20} style={{ color: '#6b7280' }} />
                    </div>
                    <div>
                      <strong>{transportData.route.routeName}</strong>
                      <small>Route {transportData.route.routeNumber}</small>
                    </div>
                  </div>

                  {transportData.assignedPickupPoint && (
                    <div className="platform-compact-row">
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          background: '#f3f4f6',
                          borderRadius: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <MapPin size={20} style={{ color: '#7c3aed' }} />
                      </div>
                      <div>
                        <strong>{transportData.assignedPickupPoint.name}</strong>
                        <small>{transportData.assignedPickupPoint.address || 'Your pickup point'}</small>
                      </div>
                      {transportData.assignedPickupPoint.estimatedTime && (
                        <b style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                          <Clock size={14} />
                          {transportData.assignedPickupPoint.estimatedTime}
                        </b>
                      )}
                    </div>
                  )}

                  {transportData.driver && (
                    <div className="platform-compact-row">
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          background: '#f3f4f6',
                          borderRadius: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <User size={20} style={{ color: '#6b7280' }} />
                      </div>
                      <div>
                        <strong>{transportData.driver.name}</strong>
                        <small>Driver</small>
                      </div>
                      {transportData.driver.phoneNumber && (
                        <a
                          href={`tel:${transportData.driver.phoneNumber}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            background: '#16a34a',
                            color: 'white',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600',
                            textDecoration: 'none',
                          }}
                        >
                          <Phone size={14} />
                          Call
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Notifications */}
            <section className="superadmin-panel">
              <div className="superadmin-section-title">
                <div>
                  <h2>
                    <Bell size={19} /> Notifications
                  </h2>
                  <p>{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}</p>
                </div>
              </div>

              {notifications.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: '#9ca3af' }}>
                  <Bell size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
                  <p style={{ fontSize: '14px' }}>No notifications yet</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '400px', overflowY: 'auto' }}>
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      style={{
                        padding: '12px',
                        background: notification.isRead ? '#f9fafb' : '#fff',
                        border: `1px solid ${notification.isRead ? '#e5e7eb' : '#d1d5db'}`,
                        borderLeft: `4px solid ${
                          notification.notificationType === 'APPROACHING_1KM'
                            ? '#f59e0b'
                            : notification.notificationType === 'APPROACHING_500M'
                            ? '#f97316'
                            : notification.notificationType === 'ARRIVED'
                            ? '#16a34a'
                            : '#3b82f6'
                        }`,
                        borderRadius: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            background:
                              notification.notificationType === 'APPROACHING_1KM'
                                ? '#fef3c7'
                                : notification.notificationType === 'APPROACHING_500M'
                                ? '#fed7aa'
                                : notification.notificationType === 'ARRIVED'
                                ? '#d1fae5'
                                : '#dbeafe',
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {notification.notificationType === 'ARRIVED' ? (
                            <CheckCircle size={18} style={{ color: '#16a34a' }} />
                          ) : (
                            <AlertCircle size={18} style={{ color: notification.notificationType === 'APPROACHING_1KM' ? '#f59e0b' : '#f97316' }} />
                          )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>
                            {notification.message}
                          </div>
                          <div style={{ fontSize: '12px', color: '#6b7280' }}>
                            {notification.pickupPointName}
                          </div>
                          <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>
                            {new Date(notification.sentAt).toLocaleString('en-IN')}
                          </div>
                        </div>
                        {!notification.isRead && (
                          <button
                            onClick={() => handleMarkAsRead(notification.id)}
                            style={{
                              padding: '6px 12px',
                              background: 'white',
                              border: '1px solid #d1d5db',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '600',
                              color: '#374151',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
