import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Route as RouteIcon, Plus, Edit, Eye, MapPin, Clock, AlertTriangle,
  CheckCircle, XCircle, FileText, RefreshCw, Filter, X
} from 'lucide-react';
import { apiGet } from '../../../api.js';

export default function MyRoutes() {
  const navigate = useNavigate();

  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    loadRoutes();
  }, [statusFilter]);

  const loadRoutes = async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      if (statusFilter) {
        params.append('status', statusFilter);
      }

      const data = await apiGet(`/driver/routes?${params}`);
      setRoutes(data.routes || []);
    } catch (err) {
      setError(err.message || 'Failed to load routes');
    } finally {
      setLoading(false);
    }
  };

  const loadRouteDetails = async (routeId) => {
    try {
      const data = await apiGet(`/driver/routes/${routeId}`);
      setSelectedRoute(data.route);
      setShowDetailsModal(true);
    } catch (err) {
      setError(err.message || 'Failed to load route details');
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      DRAFT: {
        bg: '#fef3c7',
        color: '#92400e',
        icon: <FileText size={14} />,
        label: 'Draft',
      },
      PENDING_APPROVAL: {
        bg: '#dbeafe',
        color: '#1e40af',
        icon: <Clock size={14} />,
        label: 'Pending Approval',
      },
      APPROVED: {
        bg: '#d1fae5',
        color: '#065f46',
        icon: <CheckCircle size={14} />,
        label: 'Approved',
      },
      REJECTED: {
        bg: '#fee2e2',
        color: '#991b1b',
        icon: <XCircle size={14} />,
        label: 'Rejected',
      },
      ACTIVE: {
        bg: '#d1fae5',
        color: '#065f46',
        icon: <CheckCircle size={14} />,
        label: 'Active',
      },
      INACTIVE: {
        bg: '#f3f4f6',
        color: '#6b7280',
        icon: <XCircle size={14} />,
        label: 'Inactive',
      },
    };

    const style = styles[status] || styles.DRAFT;

    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: '600',
          background: style.bg,
          color: style.color,
        }}
      >
        {style.icon}
        {style.label}
      </span>
    );
  };

  const isEditable = (status) => {
    return status === 'DRAFT' || status === 'REJECTED';
  };

  const draftCount = routes.filter((r) => r.status === 'DRAFT').length;
  const pendingCount = routes.filter((r) => r.status === 'PENDING_APPROVAL').length;
  const approvedCount = routes.filter((r) => r.status === 'APPROVED' || r.status === 'ACTIVE').length;
  const rejectedCount = routes.filter((r) => r.status === 'REJECTED').length;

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
          <h2>My Routes</h2>
          <p>View and manage your route submissions. Edit drafts or create new routes.</p>
        </div>
        <button className="director-submit" onClick={() => navigate('/driver/create-route')}>
          <Plus size={16} /> Create New Route
        </button>
      </section>

      {/* Stats Overview */}
      <section className="superadmin-overview superadmin-kpis">
        <article>
          <RouteIcon />
          <span>Total Routes</span>
          <strong>{routes.length}</strong>
          <small>All created routes</small>
        </article>

        <article>
          <FileText />
          <span>Drafts</span>
          <strong className="text-warning">{draftCount}</strong>
          <small>Needs completion</small>
        </article>

        <article>
          <Clock />
          <span>Pending Approval</span>
          <strong className="text-info">{pendingCount}</strong>
          <small>Awaiting review</small>
        </article>

        <article>
          <CheckCircle />
          <span>Approved</span>
          <strong className="text-success">{approvedCount}</strong>
          <small>Ready for use</small>
        </article>
      </section>

      {/* Routes List */}
      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2>
              <RouteIcon size={19} /> Your Routes
            </h2>
            <p>Filter and manage route submissions</p>
          </div>
          <button onClick={loadRoutes} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>

        {/* Filter */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Filter size={14} style={{ color: '#6b7280' }} />
              <span style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>Filter by Status:</span>
            </div>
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
              <option value="DRAFT">Draft</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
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
        </div>

        {loading && <div className="superadmin-loading">Loading routes...</div>}

        {!loading && routes.length === 0 && (
          <div className="superadmin-empty">
            <RouteIcon size={32} style={{ color: '#d1d5db', marginBottom: '8px' }} />
            <p>{statusFilter ? 'No routes found with this status' : 'No routes created yet'}</p>
            <button
              className="director-submit"
              style={{ marginTop: '12px' }}
              onClick={() => navigate('/driver/create-route')}
            >
              <Plus size={14} /> Create Your First Route
            </button>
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
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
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
                      {getStatusBadge(route.status)}
                    </div>

                    <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '4px' }}>
                      Route Number: <strong style={{ color: '#374151' }}>{route.routeNumber}</strong>
                    </div>

                    {route.description && (
                      <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '8px' }}>
                        {route.description}
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        gap: '16px',
                        fontSize: '12px',
                        color: '#6b7280',
                        marginTop: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <MapPin size={14} />
                        <span>{route.pickupPointCount || 0} pickup points</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={14} />
                        <span>
                          Created {new Date(route.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      {route.submittedAt && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <FileText size={14} />
                          <span>
                            Submitted {new Date(route.submittedAt).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                      )}
                    </div>

                    {route.rejectionNotes && (
                      <div
                        style={{
                          marginTop: '12px',
                          padding: '10px 12px',
                          background: '#fef2f2',
                          border: '1px solid #fecaca',
                          borderRadius: '6px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '11px',
                            fontWeight: '600',
                            color: '#dc2626',
                            marginBottom: '4px',
                          }}
                        >
                          <AlertTriangle size={12} style={{ display: 'inline', marginRight: '4px' }} />
                          Rejection Reason:
                        </div>
                        <div style={{ fontSize: '12px', color: '#991b1b' }}>{route.rejectionNotes}</div>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => loadRouteDetails(route.id)}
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
                        }}
                      >
                        <Eye size={14} />
                        View Details
                      </button>

                      {isEditable(route.status) && (
                        <button
                          onClick={() => navigate(`/driver/create-route/${route.id}`)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 14px',
                            background: '#2d8e6a',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: '600',
                            color: 'white',
                            cursor: 'pointer',
                          }}
                        >
                          <Edit size={14} />
                          Edit Route
                        </button>
                      )}

                      {route.status === 'DRAFT' && route.pickupPointCount >= 2 && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            background: '#fef3c7',
                            borderRadius: '6px',
                            fontSize: '12px',
                            color: '#92400e',
                          }}
                        >
                          <AlertTriangle size={12} />
                          Ready to submit
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Details Modal */}
      {showDetailsModal && selectedRoute && (
        <div
          className="superadmin-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowDetailsModal(false);
          }}
        >
          <div className="superadmin-modal" style={{ maxWidth: '700px' }}>
            <div className="superadmin-modal-heading">
              <h2>{selectedRoute.routeName}</h2>
              <button
                type="button"
                className="superadmin-icon-button"
                onClick={() => setShowDetailsModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                {getStatusBadge(selectedRoute.status)}
                <span style={{ fontSize: '13px', color: '#6b7280' }}>
                  Route Number: <strong>{selectedRoute.routeNumber}</strong>
                </span>
              </div>

              {selectedRoute.description && (
                <div
                  style={{
                    padding: '12px',
                    background: '#f9fafb',
                    borderRadius: '8px',
                    fontSize: '13px',
                    color: '#374151',
                    marginBottom: '16px',
                  }}
                >
                  {selectedRoute.description}
                </div>
              )}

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
                    {selectedRoute.pickupPoints?.length || 0}
                  </div>
                </div>
                <div style={{ padding: '12px', background: '#f9fafb', borderRadius: '8px' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>Created</div>
                  <div style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>
                    {new Date(selectedRoute.createdAt).toLocaleDateString('en-IN')}
                  </div>
                </div>
              </div>

              {selectedRoute.rejectionNotes && (
                <div
                  style={{
                    padding: '12px',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '8px',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#dc2626', marginBottom: '6px' }}>
                    <AlertTriangle size={14} style={{ display: 'inline', marginRight: '4px' }} />
                    Rejection Reason:
                  </div>
                  <div style={{ fontSize: '13px', color: '#991b1b' }}>{selectedRoute.rejectionNotes}</div>
                </div>
              )}

              {selectedRoute.pickupPoints && selectedRoute.pickupPoints.length > 0 && (
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
                    Pickup Points
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {selectedRoute.pickupPoints.map((point, index) => (
                      <div
                        key={point.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px',
                          background: '#f9fafb',
                          borderRadius: '6px',
                        }}
                      >
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            background: '#2d8e6a',
                            color: 'white',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontWeight: '700',
                            flexShrink: 0,
                          }}
                        >
                          {index + 1}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                            {point.name}
                          </div>
                          {point.address && (
                            <div style={{ fontSize: '11px', color: '#6b7280' }}>{point.address}</div>
                          )}
                        </div>
                        {point.estimatedTime && (
                          <div style={{ fontSize: '12px', color: '#6b7280' }}>
                            <Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />
                            {point.estimatedTime}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowDetailsModal(false)}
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
              {isEditable(selectedRoute.status) && (
                <button
                  onClick={() => {
                    setShowDetailsModal(false);
                    navigate(`/driver/create-route/${selectedRoute.id}`);
                  }}
                  className="director-submit"
                >
                  <Edit size={14} />
                  Edit Route
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
