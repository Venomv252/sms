import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin, Plus, Edit, Trash2, Save, ArrowUp, ArrowDown, Navigation,
  Clock, CheckCircle, AlertTriangle, RefreshCw, X, Send, Locate
} from 'lucide-react';
import { apiGet, apiPost, apiPatch, apiDelete } from '../../../api.js';

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom map controller to update center
function MapController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom || map.getZoom(), { duration: 1 });
    }
  }, [center, zoom, map]);
  return null;
}

export default function CreateRoute() {
  const navigate = useNavigate();
  const { id } = useParams(); // For editing existing route
  const mapRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [route, setRoute] = useState(null);
  const [pickupPoints, setPickupPoints] = useState([]);
  
  // Form states
  const [routeName, setRouteName] = useState('');
  const [description, setDescription] = useState('');
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | requesting | active | error
  
  // Pickup point form
  const [showLocationForm, setShowLocationForm] = useState(false);
  const [locationForm, setLocationForm] = useState({
    name: '',
    address: '',
    latitude: null,
    longitude: null,
    estimatedTime: '',
  });
  const [editingPointId, setEditingPointId] = useState(null);

  // Map state
  const [mapCenter, setMapCenter] = useState([12.9716, 77.5946]); // Default: Bangalore
  const [mapZoom, setMapZoom] = useState(12);

  useEffect(() => {
    if (id) {
      loadRoute(id);
    }
  }, [id]);

  const loadRoute = async (routeId) => {
    setLoading(true);
    try {
      const data = await apiGet(`/driver/routes/${routeId}`);
      const routeData = data.route;
      setRoute(routeData);
      setRouteName(routeData.routeName);
      setDescription(routeData.description || '');
      setPickupPoints(routeData.pickupPoints || []);
      
      if (routeData.pickupPoints && routeData.pickupPoints.length > 0) {
        const firstPoint = routeData.pickupPoints[0];
        setMapCenter([firstPoint.latitude, firstPoint.longitude]);
        setMapZoom(13);
      }
    } catch (err) {
      setError(err.message || 'Failed to load route');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoute = async (e) => {
    e.preventDefault();
    if (!routeName.trim()) {
      setError('Route name is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await apiPost('/driver/routes', {
        routeName,
        description,
      });
      setRoute(data.route);
      setSuccess('Route created! Now add pickup points.');
    } catch (err) {
      setError(err.message || 'Failed to create route');
    } finally {
      setLoading(false);
    }
  };

  const handleGetCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setIsGettingLocation(true);
    setGpsStatus('requesting');
    setError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCurrentLocation({ latitude, longitude });
        setLocationForm(prev => ({
          ...prev,
          latitude,
          longitude,
        }));
        setMapCenter([latitude, longitude]);
        setMapZoom(16);
        setGpsStatus('active');
        setIsGettingLocation(false);
        setShowLocationForm(true);
        setSuccess(`📍 Location captured: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
      },
      (err) => {
        setIsGettingLocation(false);
        setGpsStatus('error');
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError('Location permission denied. Please enable location access in your browser settings.');
            break;
          case err.POSITION_UNAVAILABLE:
            setError('Location information unavailable. Please check your GPS/network.');
            break;
          case err.TIMEOUT:
            setError('Location request timed out. Please try again.');
            break;
          default:
            setError('Unable to get location. Please try again.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleSaveLocation = async (e) => {
    e.preventDefault();
    if (!route) {
      setError('Please create a route first');
      return;
    }

    if (!locationForm.name || !locationForm.latitude || !locationForm.longitude) {
      setError('Name and location coordinates are required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (editingPointId) {
        // Update existing point
        await apiPatch(`/driver/routes/${route.id}/locations/${editingPointId}`, {
          name: locationForm.name,
          estimatedTime: locationForm.estimatedTime || null,
        });
        setSuccess('Pickup point updated!');
      } else {
        // Add new point
        await apiPost(`/driver/routes/${route.id}/locations`, {
          name: locationForm.name,
          address: locationForm.address,
          latitude: locationForm.latitude,
          longitude: locationForm.longitude,
          estimatedTime: locationForm.estimatedTime || null,
        });
        setSuccess('Pickup point added!');
      }

      // Reload route to get updated pickup points
      await loadRoute(route.id);
      
      // Reset form
      setLocationForm({
        name: '',
        address: '',
        latitude: null,
        longitude: null,
        estimatedTime: '',
      });
      setShowLocationForm(false);
      setEditingPointId(null);
      setCurrentLocation(null);
    } catch (err) {
      setError(err.message || 'Failed to save pickup point');
    } finally {
      setLoading(false);
    }
  };

  const handleEditPoint = (point) => {
    setLocationForm({
      name: point.name,
      address: point.address || '',
      latitude: point.latitude,
      longitude: point.longitude,
      estimatedTime: point.estimatedTime || '',
    });
    setEditingPointId(point.id);
    setShowLocationForm(true);
    setMapCenter([point.latitude, point.longitude]);
    setMapZoom(16);
  };

  const handleDeletePoint = async (pointId) => {
    if (!window.confirm('Remove this pickup point?')) {
      return;
    }

    try {
      await apiDelete(`/driver/routes/${route.id}/locations/${pointId}`);
      setSuccess('Pickup point removed');
      await loadRoute(route.id);
    } catch (err) {
      setError(err.message || 'Failed to remove pickup point');
    }
  };

  const handleReorder = async (pointId, direction) => {
    const currentIndex = pickupPoints.findIndex(p => p.id === pointId);
    if (
      (direction === 'up' && currentIndex === 0) ||
      (direction === 'down' && currentIndex === pickupPoints.length - 1)
    ) {
      return;
    }

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const reordered = [...pickupPoints];
    [reordered[currentIndex], reordered[newIndex]] = [reordered[newIndex], reordered[currentIndex]];

    try {
      await apiPatch(`/driver/routes/${route.id}/reorder`, {
        pickupPointIds: reordered.map(p => p.id),
      });
      setPickupPoints(reordered);
      setSuccess('Pickup points reordered');
    } catch (err) {
      setError(err.message || 'Failed to reorder pickup points');
    }
  };

  const handleSubmitForApproval = async () => {
    if (!route) return;

    if (pickupPoints.length < 2) {
      setError('At least 2 pickup points are required to submit for approval');
      return;
    }

    if (!window.confirm('Submit this route for principal approval? You won\'t be able to edit it after submission.')) {
      return;
    }

    setLoading(true);
    try {
      await apiPost(`/driver/routes/${route.id}/submit`, {});
      setSuccess('Route submitted for approval!');
      setTimeout(() => {
        navigate('/driver/dashboard/my-routes');
      }, 2000);
    } catch (err) {
      setError(err.message || 'Failed to submit route');
    } finally {
      setLoading(false);
    }
  };

  const isEditable = !route || route.status === 'DRAFT' || route.status === 'REJECTED';

  return (
    <>
      {/* Error/Success Messages */}
      {error && (
        <div className="superadmin-error">
          {error}
          <button onClick={() => setError('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {success && (
        <div className="superadmin-success">
          {success}
          <button onClick={() => setSuccess('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Page Intro */}
      <section className="platform-page-intro">
        <div>
          <h2>{id ? 'Edit Route' : 'Create New Route'}</h2>
          <p>
            Record pickup points using GPS location. Add at least 2 points to submit for approval.
          </p>
        </div>
        {route && isEditable && pickupPoints.length >= 2 && (
          <button className="director-submit" onClick={handleSubmitForApproval} disabled={loading}>
            <Send size={16} /> Submit for Approval
          </button>
        )}
      </section>

      {/* Route Basic Info */}
      {!route && (
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>Route Information</h2>
              <p>Provide basic details about the route</p>
            </div>
          </div>

          <form onSubmit={handleCreateRoute} style={{ maxWidth: '600px' }}>
            <div className="director-form-group">
              <label>
                Route Name <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="text"
                value={routeName}
                onChange={(e) => setRouteName(e.target.value)}
                placeholder="e.g., Morning Route A, Whitefield Express"
                required
                maxLength={100}
              />
            </div>

            <div className="director-form-group">
              <label>Description (Optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of the route coverage area..."
                rows={3}
                maxLength={500}
              />
            </div>

            <button type="submit" className="director-submit" disabled={loading}>
              {loading ? (
                <>
                  <RefreshCw size={14} className="spin" /> Creating...
                </>
              ) : (
                <>
                  <Save size={14} /> Create Route
                </>
              )}
            </button>
          </form>
        </section>
      )}

      {/* Route Details & Status */}
      {route && (
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>{route.routeName}</h2>
              <p>
                Route Number: {route.routeNumber} • Status:{' '}
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: '600',
                    background:
                      route.status === 'DRAFT'
                        ? '#fef3c7'
                        : route.status === 'PENDING_APPROVAL'
                        ? '#dbeafe'
                        : route.status === 'APPROVED'
                        ? '#d1fae5'
                        : '#fee2e2',
                    color:
                      route.status === 'DRAFT'
                        ? '#92400e'
                        : route.status === 'PENDING_APPROVAL'
                        ? '#1e40af'
                        : route.status === 'APPROVED'
                        ? '#065f46'
                        : '#991b1b',
                  }}
                >
                  {route.status}
                </span>
              </p>
            </div>
          </div>

          {route.rejectionNotes && (
            <div
              style={{
                padding: '12px 16px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                marginBottom: '16px',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#dc2626', marginBottom: '4px' }}>
                <AlertTriangle size={14} style={{ display: 'inline', marginRight: '4px' }} />
                Rejection Reason:
              </div>
              <div style={{ fontSize: '13px', color: '#991b1b' }}>{route.rejectionNotes}</div>
            </div>
          )}
        </section>
      )}

      {/* GPS Location Recording */}
      {route && isEditable && (
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <Navigation size={19} /> Add Pickup Points
              </h2>
              <p>Use GPS to record pickup locations along your route</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {gpsStatus !== 'idle' && (
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  background: gpsStatus === 'active' ? '#d1fae5' : gpsStatus === 'requesting' ? '#fef3c7' : '#fee2e2',
                  color: gpsStatus === 'active' ? '#065f46' : gpsStatus === 'requesting' ? '#92400e' : '#991b1b'
                }}>
                  <span style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: gpsStatus === 'active' ? '#10b981' : gpsStatus === 'requesting' ? '#f59e0b' : '#ef4444',
                    animation: gpsStatus === 'requesting' ? 'pulse 2s infinite' : 'none'
                  }} />
                  GPS {gpsStatus}
                </span>
              )}
              {!showLocationForm && (
                <button
                  className="director-submit"
                  onClick={handleGetCurrentLocation}
                  disabled={isGettingLocation}
                >
                  {isGettingLocation ? (
                    <>
                      <RefreshCw size={14} className="spin" /> Getting Location...
                    </>
                  ) : (
                    <>
                      <Locate size={14} /> Capture Current Location
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {showLocationForm && (
            <form onSubmit={handleSaveLocation} style={{ marginTop: '16px', maxWidth: '600px' }}>
              <div className="director-form-group">
                <label>
                  Pickup Point Name <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  value={locationForm.name}
                  onChange={(e) => setLocationForm({ ...locationForm, name: e.target.value })}
                  placeholder="e.g., Main Gate, Bus Stop A"
                  required
                />
              </div>

              <div className="director-form-group">
                <label>Address / Landmark</label>
                <input
                  type="text"
                  value={locationForm.address}
                  onChange={(e) => setLocationForm({ ...locationForm, address: e.target.value })}
                  placeholder="e.g., Near City Mall"
                />
              </div>

              <div className="director-form-group">
                <label>GPS Coordinates</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <input
                    type="number"
                    step="any"
                    value={locationForm.latitude || ''}
                    readOnly
                    placeholder="Latitude"
                    style={{ background: '#f9fafb' }}
                  />
                  <input
                    type="number"
                    step="any"
                    value={locationForm.longitude || ''}
                    readOnly
                    placeholder="Longitude"
                    style={{ background: '#f9fafb' }}
                  />
                </div>
              </div>

              <div className="director-form-group">
                <label>Estimated Time (Optional)</label>
                <input
                  type="time"
                  value={locationForm.estimatedTime}
                  onChange={(e) => setLocationForm({ ...locationForm, estimatedTime: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="director-submit" disabled={loading}>
                  {loading ? (
                    <>
                      <RefreshCw size={14} className="spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Save size={14} /> {editingPointId ? 'Update' : 'Save'} Pickup Point
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLocationForm(false);
                    setLocationForm({
                      name: '',
                      address: '',
                      latitude: null,
                      longitude: null,
                      estimatedTime: '',
                    });
                    setEditingPointId(null);
                    setCurrentLocation(null);
                  }}
                  style={{
                    padding: '10px 18px',
                    background: '#fff',
                    color: '#374151',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Map View - Always visible */}
      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2>
              <MapPin size={19} /> Route Map
            </h2>
            <p>
              {pickupPoints.length === 0 
                ? 'Add pickup points to see them on the map' 
                : `${pickupPoints.length} pickup point${pickupPoints.length !== 1 ? 's' : ''} recorded`}
            </p>
          </div>
          {pickupPoints.length > 0 && (
            <button
              onClick={() => {
                if (pickupPoints.length > 0) {
                  const firstPoint = pickupPoints[0];
                  setMapCenter([firstPoint.latitude, firstPoint.longitude]);
                  setMapZoom(13);
                }
              }}
              style={{
                padding: '8px 12px',
                background: '#fff',
                color: '#374151',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <MapPin size={14} /> Fit to Route
            </button>
          )}
        </div>

        <div style={{ 
          borderRadius: '12px', 
          overflow: 'hidden', 
          border: '1px solid #e5e7eb', 
          height: pickupPoints.length > 0 ? '450px' : '350px',
          position: 'relative'
        }}>
          <MapContainer 
            center={mapCenter} 
            zoom={mapZoom} 
            style={{ height: '100%', width: '100%' }}
            ref={mapRef}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            <MapController center={mapCenter} zoom={mapZoom} />

            {/* Pickup points markers */}
            {pickupPoints.map((point, index) => {
              const isStart = index === 0;
              const isEnd = index === pickupPoints.length - 1;
              
              const icon = L.divIcon({
                className: '',
                html: `<div style="
                  background: ${isStart ? '#10b981' : isEnd ? '#ef4444' : '#2d8e6a'};
                  width: 36px;
                  height: 36px;
                  border-radius: 50%;
                  border: 3px solid white;
                  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  font-size: 14px;
                  font-weight: 700;
                  color: white;
                ">${isStart ? '🏁' : isEnd ? '🏁' : index + 1}</div>`,
                iconSize: [36, 36],
                iconAnchor: [18, 18],
              });

              return (
                <Marker key={point.id} position={[point.latitude, point.longitude]} icon={icon}>
                  <Popup>
                    <div style={{ minWidth: '150px' }}>
                      <strong style={{ fontSize: '14px' }}>{index + 1}. {point.name}</strong>
                      {point.address && (
                        <>
                          <br />
                          <span style={{ fontSize: '12px', color: '#666' }}>{point.address}</span>
                        </>
                      )}
                      {point.estimatedTime && (
                        <>
                          <br />
                          <span style={{ fontSize: '11px', color: '#999' }}>
                            <Clock size={11} style={{ display: 'inline', marginRight: '4px' }} />
                            ETA: {point.estimatedTime}
                          </span>
                        </>
                      )}
                      <br />
                      <span style={{ fontSize: '10px', color: '#aaa' }}>
                        📍 {point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}
                      </span>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {/* Route polyline */}
            {pickupPoints.length > 1 && (
              <Polyline
                positions={pickupPoints.map((p) => [p.latitude, p.longitude])}
                color="#2d8e6a"
                weight={4}
                opacity={0.7}
                dashArray="10,5"
              />
            )}

            {/* Current location marker (blue pulsing dot) */}
            {currentLocation && (
              <Marker
                position={[currentLocation.latitude, currentLocation.longitude]}
                icon={L.divIcon({
                  className: '',
                  html: `<div style="
                    background: #3b82f6;
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    border: 3px solid white;
                    box-shadow: 0 0 10px rgba(59,130,246,0.6);
                    animation: pulse 2s infinite;
                  "></div>`,
                  iconSize: [20, 20],
                  iconAnchor: [10, 10],
                })}
              >
                <Popup>
                  <strong>📍 Your Current Location</strong>
                  <br />
                  <span style={{ fontSize: '11px' }}>
                    {currentLocation.latitude.toFixed(5)}, {currentLocation.longitude.toFixed(5)}
                  </span>
                </Popup>
              </Marker>
            )}
          </MapContainer>
          
          {/* Map overlay instructions */}
          {pickupPoints.length === 0 && !currentLocation && (
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              background: 'rgba(255,255,255,0.95)',
              padding: '24px',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              textAlign: 'center',
              maxWidth: '300px',
              zIndex: 1000,
              pointerEvents: 'none'
            }}>
              <Locate size={32} style={{ color: '#2d8e6a', margin: '0 auto 12px' }} />
              <div style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                Start Recording Route
              </div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                Tap "Capture Current Location" to add your first pickup point
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Pickup Points List */}
      {route && pickupPoints.length > 0 && (
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>Pickup Points Sequence</h2>
              <p>Drag to reorder or edit individual points</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {pickupPoints.map((point, index) => (
              <div
                key={point.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '14px',
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    background: '#2d8e6a',
                    color: 'white',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '14px',
                    fontWeight: '700',
                    flexShrink: 0,
                  }}
                >
                  {index + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: '14px', color: '#1f2937', display: 'block' }}>{point.name}</strong>
                  {point.address && (
                    <span style={{ fontSize: '12px', color: '#6b7280', display: 'block' }}>{point.address}</span>
                  )}
                  <small style={{ fontSize: '11px', color: '#9ca3af', display: 'block', marginTop: '2px' }}>
                    📍 {point.latitude.toFixed(6)}, {point.longitude.toFixed(6)}
                  </small>
                </div>
                {point.estimatedTime && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      background: '#f3f4f6',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: '#374151',
                    }}
                  >
                    <Clock size={14} />
                    {point.estimatedTime}
                  </div>
                )}
                {isEditable && (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => handleReorder(point.id, 'up')}
                      disabled={index === 0}
                      style={{
                        padding: '6px',
                        background: index === 0 ? '#f3f4f6' : '#fff',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        cursor: index === 0 ? 'not-allowed' : 'pointer',
                        color: index === 0 ? '#9ca3af' : '#374151',
                      }}
                      title="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      onClick={() => handleReorder(point.id, 'down')}
                      disabled={index === pickupPoints.length - 1}
                      style={{
                        padding: '6px',
                        background: index === pickupPoints.length - 1 ? '#f3f4f6' : '#fff',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        cursor: index === pickupPoints.length - 1 ? 'not-allowed' : 'pointer',
                        color: index === pickupPoints.length - 1 ? '#9ca3af' : '#374151',
                      }}
                      title="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      onClick={() => handleEditPoint(point)}
                      style={{
                        padding: '6px',
                        background: '#fff',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        color: '#374151',
                      }}
                      title="Edit"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => handleDeletePoint(point.id)}
                      style={{
                        padding: '6px',
                        background: '#fff',
                        border: '1px solid #fecaca',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        color: '#dc2626',
                      }}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {isEditable && pickupPoints.length >= 2 && (
            <div
              style={{
                marginTop: '16px',
                padding: '16px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <CheckCircle size={18} style={{ color: '#16a34a' }} />
                <strong style={{ color: '#16a34a' }}>Ready to Submit</strong>
              </div>
              <p style={{ fontSize: '13px', color: '#15803d', marginBottom: '12px' }}>
                Your route has {pickupPoints.length} pickup points and meets the minimum requirement. You can submit
                it for principal approval.
              </p>
              <button className="director-submit" onClick={handleSubmitForApproval} disabled={loading}>
                <Send size={14} /> Submit for Approval
              </button>
            </div>
          )}

          {isEditable && pickupPoints.length === 1 && (
            <div
              style={{
                marginTop: '16px',
                padding: '16px',
                background: '#fef3c7',
                border: '1px solid #fde68a',
                borderRadius: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <AlertTriangle size={18} style={{ color: '#d97706' }} />
                <strong style={{ color: '#92400e' }}>Add More Pickup Points</strong>
              </div>
              <p style={{ fontSize: '13px', color: '#92400e' }}>
                You need at least 2 pickup points to submit the route for approval.
              </p>
            </div>
          )}
        </section>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.6);
          }
          50% {
            box-shadow: 0 0 0 10px rgba(59, 130, 246, 0);
          }
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </>
  );
}
