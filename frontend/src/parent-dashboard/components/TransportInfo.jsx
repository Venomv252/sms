import React, { useState, useEffect } from 'react';
import { Bus, MapPin, Phone, Clock, User, AlertCircle, Navigation, Radio } from 'lucide-react';
import { apiGet } from '../../api.js';

/**
 * TransportInfo Component
 * Displays transport details for selected students
 * @param {Array} selectedStudentIds - Array of student IDs to show transport info for
 */
export default function TransportInfo({ selectedStudentIds = [] }) {
  const [transportData, setTransportData] = useState({});
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (selectedStudentIds.length > 0) {
      loadTransportInfo();
    }
  }, [selectedStudentIds]);

  const loadTransportInfo = async () => {
    setLoading(true);
    const newTransportData = {};
    const newErrors = {};

    // Fetch transport info for each selected student
    for (const studentId of selectedStudentIds) {
      try {
        const response = await apiGet(`/parent/transport/${studentId}`);
        newTransportData[studentId] = response.data || response;
      } catch (err) {
        console.error(`Error loading transport for student ${studentId}:`, err);
        newErrors[studentId] = err.message || 'Failed to load transport information';
      }
    }

    setTransportData(newTransportData);
    setErrors(newErrors);
    setLoading(false);
  };

  if (selectedStudentIds.length === 0) {
    return (
      <div style={styles.emptyState}>
        <Bus size={48} color="#d1d5db" />
        <h3 style={styles.emptyTitle}>No Student Selected</h3>
        <p style={styles.emptyText}>
          Please select at least one child from above to view their transport information.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <span>Loading transport information...</span>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerContent}>
          <Bus size={22} color="#2d8e6a" />
          <h2 style={styles.title}>Transport Information</h2>
        </div>
        <span style={styles.badge}>
          {selectedStudentIds.length} {selectedStudentIds.length === 1 ? 'child' : 'children'}
        </span>
      </div>

      <div style={styles.transportGrid}>
        {selectedStudentIds.map((studentId) => {
          const transport = transportData[studentId];
          const error = errors[studentId];

          return (
            <TransportCard
              key={studentId}
              studentId={studentId}
              transport={transport}
              error={error}
            />
          );
        })}
      </div>
    </div>
  );
}

function TransportCard({ studentId, transport, error }) {
  if (error) {
    return (
      <div style={styles.card}>
        <div style={styles.errorCard}>
          <AlertCircle size={24} color="#dc2626" />
          <div>
            <h4 style={styles.errorTitle}>Error Loading Transport</h4>
            <p style={styles.errorText}>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!transport) {
    return (
      <div style={styles.card}>
        <div style={styles.loadingCard}>
          <div style={styles.spinner}></div>
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  // No transport assigned
  if (!transport.hasTransport || !transport.assignment) {
    return (
      <div style={styles.card}>
        <div style={styles.noTransportCard}>
          <Bus size={32} color="#9ca3af" />
          <h4 style={styles.noTransportTitle}>{transport.studentName || 'Student'}</h4>
          <p style={styles.noTransportText}>No transport service assigned</p>
          <small style={styles.noTransportHint}>
            Contact school administration to arrange bus service
          </small>
        </div>
      </div>
    );
  }

  const assignment = transport.assignment;
  const route = assignment.route;
  const bus = route?.bus;
  const driver = bus?.driver;
  const pickupPoint = assignment.pickupPoint;
  const activeTrip = transport.activeTrip;

  return (
    <div style={styles.card}>
      {/* Student Name Header */}
      <div style={styles.cardHeader}>
        <h3 style={styles.studentName}>{transport.studentName}</h3>
        {activeTrip ? (
          <span style={styles.statusBadgeLive}>
            <Radio size={12} />
            Live Trip
          </span>
        ) : (
          <span style={styles.statusBadgeInactive}>Inactive</span>
        )}
      </div>

      {/* Bus Information */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <Bus size={18} color="#2d8e6a" />
          <h4 style={styles.sectionTitle}>Bus Details</h4>
        </div>
        <div style={styles.infoGrid}>
          <InfoItem
            label="Bus Number"
            value={bus?.busNumber || 'N/A'}
            icon="🚌"
          />
          <InfoItem
            label="Registration"
            value={bus?.registrationNumber || 'N/A'}
            icon="📝"
          />
          <InfoItem
            label="Capacity"
            value={bus?.capacity ? `${bus.capacity} seats` : 'N/A'}
            icon="👥"
          />
          <InfoItem
            label="Status"
            value={bus?.status === 'active' ? 'Active' : 'Inactive'}
            icon="✓"
            valueColor={bus?.status === 'active' ? '#059669' : '#6b7280'}
          />
        </div>
      </div>

      {/* Driver Information */}
      {driver && (
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <User size={18} color="#2d8e6a" />
            <h4 style={styles.sectionTitle}>Driver Details</h4>
          </div>
          <div style={styles.driverCard}>
            <div style={styles.driverAvatar}>
              {driver.name?.charAt(0).toUpperCase() || 'D'}
            </div>
            <div style={styles.driverInfo}>
              <h5 style={styles.driverName}>{driver.name || 'Driver'}</h5>
              <div style={styles.driverDetails}>
                <span style={styles.driverDetail}>
                  License: {driver.licenseNumber || 'N/A'}
                </span>
                {driver.phoneNumber && (
                  <a href={`tel:${driver.phoneNumber}`} style={styles.phoneLink}>
                    <Phone size={14} />
                    {driver.phoneNumber}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Route Information */}
      {route && (
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <Navigation size={18} color="#2d8e6a" />
            <h4 style={styles.sectionTitle}>Route Information</h4>
          </div>
          <div style={styles.infoGrid}>
            <InfoItem
              label="Route Name"
              value={route.routeName || 'N/A'}
              icon="🛣️"
              fullWidth
            />
            <InfoItem
              label="Start Location"
              value={route.startLocation || 'N/A'}
              icon="📍"
            />
            <InfoItem
              label="End Location"
              value={route.endLocation || 'N/A'}
              icon="🏁"
            />
          </div>
        </div>
      )}

      {/* Pickup Point Information */}
      {pickupPoint && (
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <MapPin size={18} color="#2d8e6a" />
            <h4 style={styles.sectionTitle}>Pickup Point</h4>
          </div>
          <div style={styles.pickupCard}>
            <div style={styles.pickupIcon}>📍</div>
            <div style={styles.pickupInfo}>
              <h5 style={styles.pickupName}>{pickupPoint.name}</h5>
              {pickupPoint.address && (
                <p style={styles.pickupAddress}>{pickupPoint.address}</p>
              )}
              <div style={styles.pickupTimes}>
                <div style={styles.timeItem}>
                  <Clock size={14} color="#059669" />
                  <span>Pickup: {pickupPoint.pickupTime || 'N/A'}</span>
                </div>
                <div style={styles.timeItem}>
                  <Clock size={14} color="#dc2626" />
                  <span>Drop: {pickupPoint.dropTime || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Trip Information */}
      {activeTrip && (
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <Radio size={18} color="#059669" />
            <h4 style={styles.sectionTitle}>Live Trip Status</h4>
          </div>
          <div style={styles.tripCard}>
            <div style={styles.infoGrid}>
              <InfoItem
                label="Trip Type"
                value={activeTrip.tripType === 'pickup' ? 'Morning Pickup' : 'Afternoon Drop'}
                icon="🚦"
              />
              <InfoItem
                label="Status"
                value={activeTrip.status || 'In Progress'}
                icon="📊"
                valueColor="#059669"
              />
              {activeTrip.currentLocation && (
                <>
                  <InfoItem
                    label="Current Latitude"
                    value={activeTrip.currentLocation.lat?.toFixed(6) || 'N/A'}
                    icon="🌐"
                  />
                  <InfoItem
                    label="Current Longitude"
                    value={activeTrip.currentLocation.lng?.toFixed(6) || 'N/A'}
                    icon="🌐"
                  />
                </>
              )}
              {activeTrip.startTime && (
                <InfoItem
                  label="Started At"
                  value={new Date(activeTrip.startTime).toLocaleTimeString()}
                  icon="⏰"
                />
              )}
            </div>
            <div style={styles.tripNote}>
              <AlertCircle size={14} color="#2563eb" />
              <span>
                Live location tracking is active. Driver is en route.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoItem({ label, value, icon, valueColor, fullWidth }) {
  return (
    <div style={{ ...styles.infoItem, ...(fullWidth ? styles.infoItemFull : {}) }}>
      <div style={styles.infoLabel}>
        {icon && <span style={styles.infoIcon}>{icon}</span>}
        {label}
      </div>
      <div style={{ ...styles.infoValue, ...(valueColor ? { color: valueColor } : {}) }}>
        {value}
      </div>
    </div>
  );
}

const styles = {
  container: {
    marginTop: '24px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    flexWrap: 'wrap',
    gap: '12px',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  title: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#18352b',
    margin: 0,
  },
  badge: {
    padding: '6px 14px',
    background: '#d1fae5',
    color: '#065f46',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
  },
  transportGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
    gap: '20px',
  },
  card: {
    background: '#ffffff',
    borderRadius: '12px',
    border: '1px solid #e1e9e4',
    padding: '20px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    paddingBottom: '16px',
    borderBottom: '2px solid #f3f4f6',
  },
  studentName: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#18352b',
    margin: 0,
  },
  statusBadgeLive: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    background: '#d1fae5',
    color: '#065f46',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
  },
  statusBadgeInactive: {
    padding: '6px 12px',
    background: '#f3f4f6',
    color: '#6b7280',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
  },
  section: {
    marginBottom: '20px',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '12px',
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: '700',
    color: '#18352b',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    margin: 0,
  },
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '12px',
  },
  infoItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  infoItemFull: {
    gridColumn: '1 / -1',
  },
  infoLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: '#6d7c75',
    fontWeight: '500',
  },
  infoIcon: {
    fontSize: '14px',
  },
  infoValue: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#18352b',
  },
  driverCard: {
    display: 'flex',
    gap: '14px',
    padding: '14px',
    background: '#f9fafb',
    borderRadius: '10px',
    border: '1px solid #e5e7eb',
  },
  driverAvatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #2d8e6a 0%, #0a7c59 100%)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '20px',
    fontWeight: '700',
    flexShrink: 0,
  },
  driverInfo: {
    flex: 1,
    minWidth: 0,
  },
  driverName: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#18352b',
    marginBottom: '6px',
  },
  driverDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  driverDetail: {
    fontSize: '13px',
    color: '#6d7c75',
  },
  phoneLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '13px',
    color: '#2d8e6a',
    textDecoration: 'none',
    fontWeight: '600',
  },
  pickupCard: {
    display: 'flex',
    gap: '12px',
    padding: '14px',
    background: '#eff6ff',
    borderRadius: '10px',
    border: '1px solid #bfdbfe',
  },
  pickupIcon: {
    fontSize: '24px',
    flexShrink: 0,
  },
  pickupInfo: {
    flex: 1,
    minWidth: 0,
  },
  pickupName: {
    fontSize: '15px',
    fontWeight: '700',
    color: '#18352b',
    marginBottom: '4px',
  },
  pickupAddress: {
    fontSize: '13px',
    color: '#6d7c75',
    marginBottom: '10px',
  },
  pickupTimes: {
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap',
  },
  timeItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '13px',
    fontWeight: '600',
    color: '#18352b',
  },
  tripCard: {
    padding: '14px',
    background: '#f0fdf4',
    borderRadius: '10px',
    border: '1px solid #bbf7d0',
  },
  tripNote: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '12px',
    padding: '10px',
    background: '#dbeafe',
    color: '#1e40af',
    borderRadius: '8px',
    fontSize: '12px',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    textAlign: 'center',
    background: '#ffffff',
    borderRadius: '12px',
    border: '2px dashed #e5e7eb',
  },
  emptyTitle: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#374151',
    marginTop: '16px',
    marginBottom: '8px',
  },
  emptyText: {
    fontSize: '14px',
    color: '#6b7280',
    maxWidth: '400px',
    margin: 0,
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    padding: '60px 20px',
    color: '#6d7c75',
  },
  spinner: {
    width: '24px',
    height: '24px',
    border: '3px solid #e1e9e4',
    borderTop: '3px solid #2d8e6a',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  loadingCard: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    padding: '40px 20px',
    color: '#6d7c75',
  },
  errorCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
    background: '#fee2e2',
    color: '#dc2626',
    borderRadius: '10px',
  },
  errorTitle: {
    fontSize: '15px',
    fontWeight: '700',
    marginBottom: '4px',
  },
  errorText: {
    fontSize: '13px',
    margin: 0,
  },
  noTransportCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
    textAlign: 'center',
  },
  noTransportTitle: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#374151',
    marginTop: '12px',
    marginBottom: '8px',
  },
  noTransportText: {
    fontSize: '14px',
    color: '#6b7280',
    marginBottom: '8px',
  },
  noTransportHint: {
    fontSize: '12px',
    color: '#9ca3af',
  },
};
