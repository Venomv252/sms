import React, { useState, useEffect } from 'react';
import {
  Phone, Plus, Edit2, Trash2, AlertCircle, MapPin, Navigation,
  Users, Shield, Radio, Clock, X, Save, Loader
} from 'lucide-react';
import { apiGet, apiPost, apiPatch, apiDelete } from '../../../api.js';

export default function EmergencyAssistance() {
  const [activeTab, setActiveTab] = useState('contacts'); // contacts, buses, police

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Driver Dashboard</a>
        <span>›</span>
        <span>Emergency & Nearby Assistance</span>
      </div>

      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <h1 className="page-title">Emergency & Nearby Assistance</h1>
          <p className="page-subtitle">
            Manage your emergency contacts, find nearby buses, and locate police stations
          </p>
        </div>
        <div className="flex gap-10">
          <span className="tag tag-blue">Safety Features</span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={styles.tabContainer}>
        <button
          onClick={() => setActiveTab('contacts')}
          style={{
            ...styles.tab,
            ...(activeTab === 'contacts' ? styles.tabActive : {}),
          }}
        >
          <Phone size={18} />
          Personal Emergency Contacts
        </button>
        <button
          onClick={() => setActiveTab('buses')}
          style={{
            ...styles.tab,
            ...(activeTab === 'buses' ? styles.tabActive : {}),
          }}
        >
          <Users size={18} />
          Nearby School Buses
        </button>
        <button
          onClick={() => setActiveTab('police')}
          style={{
            ...styles.tab,
            ...(activeTab === 'police' ? styles.tabActive : {}),
          }}
        >
          <Shield size={18} />
          Nearest Police Stations
        </button>
      </div>

      {/* Tab Content */}
      <div style={styles.tabContent}>
        {activeTab === 'contacts' && <PersonalEmergencyContacts />}
        {activeTab === 'buses' && <NearbyBuses />}
        {activeTab === 'police' && <NearestPoliceStations />}
      </div>
    </div>
  );
}

// ============================================
// PERSONAL EMERGENCY CONTACTS SECTION
// ============================================
function PersonalEmergencyContacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiGet('/driver/personal-emergency-contacts');
      setContacts(response.data?.contacts || response.contacts || []);
    } catch (err) {
      console.error('Error loading contacts:', err);
      setError(err.message || 'Failed to load emergency contacts');
    } finally {
      setLoading(false);
    }
  };

  const handleAddContact = () => {
    if (contacts.length >= 5) {
      alert('Maximum 5 emergency contacts allowed');
      return;
    }
    setEditingContact(null);
    setShowAddModal(true);
  };

  const handleEditContact = (contact) => {
    setEditingContact(contact);
    setShowAddModal(true);
  };

  const handleDeleteContact = async (contactId) => {
    if (!confirm('Are you sure you want to delete this emergency contact?')) {
      return;
    }

    try {
      await apiDelete(`/driver/personal-emergency-contacts/${contactId}`);
      setContacts(contacts.filter(c => c.id !== contactId));
    } catch (err) {
      alert(err.message || 'Failed to delete contact');
    }
  };

  const handleSaveContact = async (contactData) => {
    try {
      if (editingContact) {
        // Update existing
        const response = await apiPatch(
          `/driver/personal-emergency-contacts/${editingContact.id}`,
          contactData
        );
        setContacts(contacts.map(c =>
          c.id === editingContact.id ? (response.data?.contact || response.contact) : c
        ));
      } else {
        // Create new
        const response = await apiPost('/driver/personal-emergency-contacts', contactData);
        setContacts([...contacts, response.data?.contact || response.contact]);
      }
      setShowAddModal(false);
      setEditingContact(null);
    } catch (err) {
      throw new Error(err.message || 'Failed to save contact');
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <Loader className="spin" size={32} color="#2d8e6a" />
        <p>Loading emergency contacts...</p>
      </div>
    );
  }

  return (
    <div>
      {error && (
        <div style={styles.errorBanner}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <div className="card mb-20">
        <div className="card-header">
          <div>
            <div className="card-title">Your Emergency Contacts</div>
            <div className="card-subtitle">
              Add up to 5 emergency contacts. These will be accessible in case of emergencies.
            </div>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleAddContact}
            disabled={contacts.length >= 5}
          >
            <Plus size={16} />
            Add Contact
          </button>
        </div>

        <div className="card-body">
          {contacts.length === 0 ? (
            <div style={styles.emptyState}>
              <Phone size={48} color="#d1d5db" />
              <h3 style={styles.emptyTitle}>No Emergency Contacts</h3>
              <p style={styles.emptyText}>
                Add emergency contacts who can be reached in case of an emergency
              </p>
              <button className="btn btn-primary" onClick={handleAddContact}>
                <Plus size={16} />
                Add Your First Contact
              </button>
            </div>
          ) : (
            <div style={styles.contactsGrid}>
              {contacts.map((contact) => (
                <ContactCard
                  key={contact.id}
                  contact={contact}
                  onEdit={handleEditContact}
                  onDelete={handleDeleteContact}
                />
              ))}
            </div>
          )}

          {contacts.length > 0 && contacts.length < 5 && (
            <div style={styles.infoNote}>
              <AlertCircle size={16} color="#2563eb" />
              <span>
                You can add {5 - contacts.length} more contact{5 - contacts.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>
      </div>

      {showAddModal && (
        <ContactModal
          contact={editingContact}
          onSave={handleSaveContact}
          onClose={() => {
            setShowAddModal(false);
            setEditingContact(null);
          }}
        />
      )}
    </div>
  );
}

function ContactCard({ contact, onEdit, onDelete }) {
  return (
    <div style={styles.contactCard}>
      <div style={styles.contactHeader}>
        <div style={styles.contactAvatar}>
          {contact.name?.charAt(0).toUpperCase() || 'C'}
        </div>
        <div style={styles.contactActions}>
          <button
            onClick={() => onEdit(contact)}
            style={styles.iconButton}
            title="Edit"
          >
            <Edit2 size={16} />
          </button>
          <button
            onClick={() => onDelete(contact.id)}
            style={{ ...styles.iconButton, ...styles.iconButtonDanger }}
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <h4 style={styles.contactName}>{contact.name}</h4>
      <p style={styles.contactRelationship}>{contact.relationship}</p>

      <div style={styles.contactPhones}>
        <a href={`tel:${contact.phoneNumber}`} style={styles.phoneLink}>
          <Phone size={14} />
          {contact.phoneNumber}
        </a>
        {contact.alternatePhone && (
          <a href={`tel:${contact.alternatePhone}`} style={styles.phoneLinkAlt}>
            <Phone size={14} />
            {contact.alternatePhone} (Alt)
          </a>
        )}
      </div>

      <div style={styles.contactFooter}>
        <span style={styles.contactDate}>
          Added {new Date(contact.createdAt).toLocaleDateString()}
        </span>
      </div>
    </div>
  );
}

function ContactModal({ contact, onSave, onClose }) {
  const [formData, setFormData] = useState({
    name: contact?.name || '',
    relationship: contact?.relationship || '',
    phoneNumber: contact?.phoneNumber || '',
    alternatePhone: contact?.alternatePhone || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.name.trim()) {
      setError('Name is required');
      return;
    }
    if (!formData.relationship.trim()) {
      setError('Relationship is required');
      return;
    }
    if (!formData.phoneNumber.trim()) {
      setError('Phone number is required');
      return;
    }

    setSaving(true);
    try {
      await onSave(formData);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h3 style={styles.modalTitle}>
            {contact ? 'Edit' : 'Add'} Emergency Contact
          </h3>
          <button onClick={onClose} style={styles.modalClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={styles.modalBody}>
            {error && (
              <div style={styles.errorBanner}>
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className="form-input"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Rajesh Kumar"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Relationship *</label>
              <input
                type="text"
                className="form-input"
                value={formData.relationship}
                onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                placeholder="e.g., Spouse, Brother, Friend"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input
                type="tel"
                className="form-input"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                placeholder="+91 98765 43210"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Alternate Phone (Optional)</label>
              <input
                type="tel"
                className="form-input"
                value={formData.alternatePhone}
                onChange={(e) => setFormData({ ...formData, alternatePhone: e.target.value })}
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          <div style={styles.modalFooter}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? (
                <>
                  <Loader className="spin" size={16} />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} />
                  {contact ? 'Update' : 'Add'} Contact
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================
// NEARBY BUSES SECTION
// ============================================
function NearbyBuses() {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState('');

  const requestLocation = () => {
    setLoading(true);
    setError('');
    setLocationError('');

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lng: longitude });
        await loadNearbyBuses(latitude, longitude);
      },
      (err) => {
        setLocationError(err.message || 'Failed to get location');
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const loadNearbyBuses = async (lat, lng) => {
    try {
      const response = await apiGet(`/driver/nearby-buses?lat=${lat}&lng=${lng}`);
      setBuses(response.data?.buses || response.buses || []);
    } catch (err) {
      console.error('Error loading nearby buses:', err);
      setError(err.message || 'Failed to load nearby buses');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="card mb-20">
        <div className="card-header">
          <div>
            <div className="card-title">Nearby School Buses</div>
            <div className="card-subtitle">
              Find other school buses within 10km radius with active GPS
            </div>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={requestLocation}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader className="spin" size={16} />
                Loading...
              </>
            ) : (
              <>
                <Navigation size={16} />
                Find Nearby Buses
              </>
            )}
          </button>
        </div>

        <div className="card-body">
          {locationError && (
            <div style={styles.errorBanner}>
              <AlertCircle size={20} />
              <span>{locationError}</span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={requestLocation}
                style={{ marginLeft: 'auto' }}
              >
                Try Again
              </button>
            </div>
          )}

          {error && (
            <div style={styles.errorBanner}>
              <AlertCircle size={20} />
              <span>{error}</span>
            </div>
          )}

          {!location && !locationError && !loading && (
            <div style={styles.emptyState}>
              <MapPin size={48} color="#d1d5db" />
              <h3 style={styles.emptyTitle}>Location Not Detected</h3>
              <p style={styles.emptyText}>
                Click the button above to allow location access and find nearby buses
              </p>
            </div>
          )}

          {location && buses.length === 0 && !loading && (
            <div style={styles.emptyState}>
              <Users size={48} color="#d1d5db" />
              <h3 style={styles.emptyTitle}>No Nearby Buses Found</h3>
              <p style={styles.emptyText}>
                No other school buses with active GPS found within 10km
              </p>
            </div>
          )}

          {buses.length > 0 && (
            <>
              <div style={styles.infoNote}>
                <MapPin size={16} color="#059669" />
                <span>
                  Found {buses.length} bus{buses.length !== 1 ? 'es' : ''} near your location
                  (within 10km with GPS updated in last 5 minutes)
                </span>
              </div>

              <div style={styles.busesGrid}>
                {buses.map((bus) => (
                  <BusCard key={bus.id} bus={bus} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function BusCard({ bus }) {
  const driver = bus.driver;
  const route = bus.currentRoute;

  return (
    <div style={styles.busCard}>
      <div style={styles.busHeader}>
        <div style={styles.busNumber}>Bus {bus.busNumber}</div>
        <span style={styles.distanceBadge}>
          {bus.distance ? `${bus.distance.toFixed(2)} km` : 'N/A'}
        </span>
      </div>

      <div style={styles.busInfo}>
        <div style={styles.busDetail}>
          <span style={styles.busLabel}>Registration:</span>
          <span style={styles.busValue}>{bus.registrationNumber}</span>
        </div>

        {route && (
          <div style={styles.busDetail}>
            <span style={styles.busLabel}>Route:</span>
            <span style={styles.busValue}>{route.routeName}</span>
          </div>
        )}

        {driver && (
          <>
            <div style={styles.busDetail}>
              <span style={styles.busLabel}>Driver:</span>
              <span style={styles.busValue}>{driver.name}</span>
            </div>

            {driver.phoneNumber && (
              <a href={`tel:${driver.phoneNumber}`} style={styles.busPhone}>
                <Phone size={14} />
                Call Driver
              </a>
            )}
          </>
        )}

        {bus.lastGPSUpdate && (
          <div style={styles.busFooter}>
            <Clock size={12} />
            <span>
              GPS updated {Math.round((Date.now() - new Date(bus.lastGPSUpdate)) / 60000)} min ago
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// NEAREST POLICE STATIONS SECTION
// ============================================
function NearestPoliceStations() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState('');

  const requestLocation = () => {
    setLoading(true);
    setError('');
    setLocationError('');

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lng: longitude });
        await loadPoliceStations(latitude, longitude);
      },
      (err) => {
        setLocationError(err.message || 'Failed to get location');
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const loadPoliceStations = async (lat, lng) => {
    try {
      const response = await apiGet(`/driver/nearest-police-stations?lat=${lat}&lng=${lng}`);
      setStations(response.data?.stations || response.stations || []);
    } catch (err) {
      console.error('Error loading police stations:', err);
      setError(err.message || 'Failed to load police stations');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="card mb-20">
        <div className="card-header">
          <div>
            <div className="card-title">Nearest Police Stations</div>
            <div className="card-subtitle">
              Find police stations within 10km using OpenStreetMap data
            </div>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={requestLocation}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader className="spin" size={16} />
                Loading...
              </>
            ) : (
              <>
                <Shield size={16} />
                Find Police Stations
              </>
            )}
          </button>
        </div>

        <div className="card-body">
          {locationError && (
            <div style={styles.errorBanner}>
              <AlertCircle size={20} />
              <span>{locationError}</span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={requestLocation}
                style={{ marginLeft: 'auto' }}
              >
                Try Again
              </button>
            </div>
          )}

          {error && (
            <div style={styles.errorBanner}>
              <AlertCircle size={20} />
              <span>{error}</span>
            </div>
          )}

          {!location && !locationError && !loading && (
            <div style={styles.emptyState}>
              <Shield size={48} color="#d1d5db" />
              <h3 style={styles.emptyTitle}>Location Not Detected</h3>
              <p style={styles.emptyText}>
                Click the button above to allow location access and find nearest police stations
              </p>
            </div>
          )}

          {location && stations.length === 0 && !loading && (
            <div style={styles.emptyState}>
              <Shield size={48} color="#d1d5db" />
              <h3 style={styles.emptyTitle}>No Police Stations Found</h3>
              <p style={styles.emptyText}>
                No police stations found within 10km. Data sourced from OpenStreetMap.
              </p>
            </div>
          )}

          {stations.length > 0 && (
            <>
              <div style={styles.infoNote}>
                <Shield size={16} color="#dc2626" />
                <span>
                  Found {stations.length} police station{stations.length !== 1 ? 's' : ''} near
                  your location (within 10km)
                </span>
              </div>

              <div style={styles.stationsGrid}>
                {stations.map((station, index) => (
                  <StationCard key={index} station={station} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StationCard({ station }) {
  return (
    <div style={styles.stationCard}>
      <div style={styles.stationHeader}>
        <div style={styles.stationIcon}>
          <Shield size={24} color="#dc2626" />
        </div>
        <div style={styles.stationHeaderContent}>
          <h4 style={styles.stationName}>{station.name}</h4>
          <span style={styles.stationDistance}>
            {station.distance ? `${station.distance.toFixed(2)} km away` : 'Distance N/A'}
          </span>
        </div>
      </div>

      {station.address && (
        <div style={styles.stationAddress}>
          <MapPin size={14} />
          <span>{station.address}</span>
        </div>
      )}

      {station.phone && (
        <a href={`tel:${station.phone}`} style={styles.stationPhone}>
          <Phone size={14} />
          {station.phone}
        </a>
      )}

      <div style={styles.stationFooter}>
        <div style={styles.stationCoords}>
          <span>📍 {station.lat?.toFixed(6)}, {station.lng?.toFixed(6)}</span>
        </div>
        {station.lat && station.lng && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            style={styles.directionsLink}
          >
            <Navigation size={14} />
            Directions
          </a>
        )}
      </div>
    </div>
  );
}

// ============================================
// STYLES
// ============================================
const styles = {
  tabContainer: {
    display: 'flex',
    gap: '8px',
    marginBottom: '24px',
    borderBottom: '2px solid #e1e9e4',
    flexWrap: 'wrap',
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 20px',
    background: 'transparent',
    border: 'none',
    borderBottom: '3px solid transparent',
    color: '#6d7c75',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  tabActive: {
    color: '#2d8e6a',
    borderBottomColor: '#2d8e6a',
    background: '#f9fafb',
  },
  tabContent: {
    marginTop: '24px',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    gap: '16px',
    color: '#6d7c75',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px 16px',
    background: '#fee2e2',
    color: '#dc2626',
    borderRadius: '8px',
    marginBottom: '20px',
    fontSize: '14px',
  },
  infoNote: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 14px',
    background: '#d1fae5',
    color: '#065f46',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '20px',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    textAlign: 'center',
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
    marginBottom: '20px',
  },

  // Contact Styles
  contactsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '16px',
  },
  contactCard: {
    padding: '16px',
    background: '#f9fafb',
    borderRadius: '12px',
    border: '1px solid #e5e7eb',
  },
  contactHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  contactAvatar: {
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
  },
  contactActions: {
    display: 'flex',
    gap: '8px',
  },
  iconButton: {
    padding: '6px',
    background: 'transparent',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    color: '#6b7280',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  iconButtonDanger: {
    color: '#dc2626',
    borderColor: '#fca5a5',
  },
  contactName: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#18352b',
    marginBottom: '4px',
  },
  contactRelationship: {
    fontSize: '13px',
    color: '#6d7c75',
    marginBottom: '12px',
  },
  contactPhones: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginBottom: '12px',
  },
  phoneLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    background: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    color: '#2d8e6a',
    fontSize: '13px',
    fontWeight: '600',
    textDecoration: 'none',
    transition: 'all 0.2s',
  },
  phoneLinkAlt: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    background: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '8px',
    color: '#3b82f6',
    fontSize: '13px',
    fontWeight: '600',
    textDecoration: 'none',
    transition: 'all 0.2s',
  },
  contactFooter: {
    paddingTop: '12px',
    borderTop: '1px solid #e5e7eb',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactDate: {
    fontSize: '11px',
    color: '#9ca3af',
  },

  // Modal Styles
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px',
  },
  modal: {
    background: '#ffffff',
    borderRadius: '12px',
    maxWidth: '500px',
    width: '100%',
    maxHeight: '90vh',
    overflow: 'auto',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 24px',
    borderBottom: '1px solid #e5e7eb',
  },
  modalTitle: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#18352b',
    margin: 0,
  },
  modalClose: {
    padding: '6px',
    background: 'transparent',
    border: 'none',
    color: '#6b7280',
    cursor: 'pointer',
    borderRadius: '6px',
    transition: 'all 0.2s',
  },
  modalBody: {
    padding: '24px',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    padding: '20px 24px',
    borderTop: '1px solid #e5e7eb',
  },

  // Bus Styles
  busesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '16px',
  },
  busCard: {
    padding: '16px',
    background: '#f9fafb',
    borderRadius: '12px',
    border: '1px solid #e5e7eb',
  },
  busHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
    paddingBottom: '12px',
    borderBottom: '1px solid #e5e7eb',
  },
  busNumber: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#18352b',
  },
  distanceBadge: {
    padding: '4px 10px',
    background: '#d1fae5',
    color: '#065f46',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '600',
  },
  busInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  busDetail: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '13px',
  },
  busLabel: {
    color: '#6d7c75',
    fontWeight: '500',
  },
  busValue: {
    color: '#18352b',
    fontWeight: '600',
  },
  busPhone: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '10px',
    background: '#2d8e6a',
    color: '#ffffff',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    textDecoration: 'none',
    marginTop: '8px',
    transition: 'all 0.2s',
  },
  busFooter: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginTop: '12px',
    paddingTop: '12px',
    borderTop: '1px solid #e5e7eb',
    fontSize: '11px',
    color: '#6b7280',
  },

  // Station Styles
  stationsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '16px',
  },
  stationCard: {
    padding: '16px',
    background: '#f9fafb',
    borderRadius: '12px',
    border: '1px solid #e5e7eb',
  },
  stationHeader: {
    display: 'flex',
    gap: '12px',
    marginBottom: '12px',
  },
  stationIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '8px',
    background: '#fee2e2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stationHeaderContent: {
    flex: 1,
    minWidth: 0,
  },
  stationName: {
    fontSize: '15px',
    fontWeight: '700',
    color: '#18352b',
    marginBottom: '4px',
    wordWrap: 'break-word',
  },
  stationDistance: {
    fontSize: '12px',
    color: '#dc2626',
    fontWeight: '600',
  },
  stationAddress: {
    display: 'flex',
    gap: '8px',
    padding: '10px',
    background: '#ffffff',
    borderRadius: '8px',
    fontSize: '12px',
    color: '#6d7c75',
    marginBottom: '8px',
  },
  stationPhone: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '10px',
    background: '#dc2626',
    color: '#ffffff',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    textDecoration: 'none',
    marginBottom: '12px',
    transition: 'all 0.2s',
  },
  stationFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    paddingTop: '12px',
    borderTop: '1px solid #e5e7eb',
    flexWrap: 'wrap',
  },
  stationCoords: {
    fontSize: '11px',
    color: '#6b7280',
  },
  directionsLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    background: '#2d8e6a',
    color: '#ffffff',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    textDecoration: 'none',
    transition: 'all 0.2s',
  },
};

// Add spin animation for loaders
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  .spin {
    animation: spin 1s linear infinite;
  }
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);
