import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import {
  Bus,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  User,
  Calendar,
  Route,
} from "lucide-react";
import { apiGet, apiPost } from "../../../api.js";

// Fix Leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Pickup point icon
const pickupIcon = L.divIcon({
  className: "",
  html: `<div style="background:#7c3aed;width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(124,58,237,0.5);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:white;"></div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

export default function RouteApprovals({ setError, setMessage }) {
  const [routes, setRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [routeDetails, setRouteDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("PENDING_APPROVAL");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [processingRouteId, setProcessingRouteId] = useState(null);

  const loadRoutes = async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "10",
        ...(statusFilter && { status: statusFilter }),
      });

      const data = await apiGet(`/principal/transport/routes?${params}`);
      setRoutes(data.routes || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message || "Unable to load routes");
    } finally {
      setLoading(false);
    }
  };

  const loadRouteDetails = async (routeId) => {
    try {
      const data = await apiGet(`/principal/transport/routes/${routeId}`);
      setRouteDetails(data.route);
    } catch (err) {
      setError(err.message || "Unable to load route details");
    }
  };

  const handleApprove = async (routeId) => {
    if (!window.confirm("Approve this route? It will become active and available for student assignments.")) {
      return;
    }

    setProcessingRouteId(routeId);
    try {
      await apiPost(`/principal/transport/routes/${routeId}/approve`, {});
      setMessage("Route approved successfully!");
      loadRoutes();
      if (selectedRoute === routeId) {
        loadRouteDetails(routeId);
      }
    } catch (err) {
      setError(err.message || "Failed to approve route");
    } finally {
      setProcessingRouteId(null);
    }
  };

  const handleRejectClick = (routeId) => {
    setSelectedRoute(routeId);
    setRejectionReason("");
    setShowRejectModal(true);
  };

  const handleRejectSubmit = async () => {
    if (!rejectionReason.trim()) {
      setError("Please provide a rejection reason");
      return;
    }

    setProcessingRouteId(selectedRoute);
    try {
      await apiPost(`/principal/transport/routes/${selectedRoute}/reject`, {
        reason: rejectionReason,
      });
      setMessage("Route rejected");
      setShowRejectModal(false);
      setRejectionReason("");
      loadRoutes();
      if (routeDetails && routeDetails.id === selectedRoute) {
        setRouteDetails(null);
        setSelectedRoute(null);
      }
    } catch (err) {
      setError(err.message || "Failed to reject route");
    } finally {
      setProcessingRouteId(null);
    }
  };

  const handleActivateToggle = async (routeId, currentStatus) => {
    const action = currentStatus ? "deactivate" : "activate";
    if (!window.confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} this route?`)) {
      return;
    }

    setProcessingRouteId(routeId);
    try {
      await apiPost(`/principal/transport/routes/${routeId}/activate`, {
        isActive: !currentStatus,
      });
      setMessage(`Route ${action}d successfully`);
      loadRoutes();
      if (selectedRoute === routeId) {
        loadRouteDetails(routeId);
      }
    } catch (err) {
      setError(err.message || `Failed to ${action} route`);
    } finally {
      setProcessingRouteId(null);
    }
  };

  useEffect(() => {
    loadRoutes();
  }, [statusFilter, page]);

  useEffect(() => {
    if (selectedRoute) {
      loadRouteDetails(selectedRoute);
    } else {
      setRouteDetails(null);
    }
  }, [selectedRoute]);

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "PENDING_APPROVAL":
        return "status-submitted";
      case "APPROVED":
        return "status-resolved";
      case "REJECTED":
        return "status-rejected";
      case "DRAFT":
        return "status-submitted";
      default:
        return "";
    }
  };

  const pendingCount = routes.filter((r) => r.status === "PENDING_APPROVAL").length;

  return (
    <>
      <section className="platform-page-intro">
        <div>
          <h2>Route Approvals</h2>
          <p>
            Review and approve driver-submitted routes. Approved routes become available for student assignments.
          </p>
        </div>
      </section>

      <section className="superadmin-overview superadmin-kpis">
        <article>
          <Route />
          <span>Total Routes</span>
          <strong>{routes.length}</strong>
          <small>In current filter</small>
        </article>

        <article>
          <AlertTriangle />
          <span>Pending Approval</span>
          <strong className="text-warning">{pendingCount}</strong>
          <small>Awaiting review</small>
        </article>

        <article>
          <CheckCircle />
          <span>Approved Routes</span>
          <strong className="text-success">
            {routes.filter((r) => r.status === "APPROVED").length}
          </strong>
          <small>Active & ready</small>
        </article>

        <article>
          <XCircle />
          <span>Rejected Routes</span>
          <strong className="text-danger">
            {routes.filter((r) => r.status === "REJECTED").length}
          </strong>
          <small>Needs revision</small>
        </article>
      </section>

      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2>
              <Bus size={19} /> Route Management
            </h2>
            <p>Filter and review submitted routes</p>
          </div>
        </div>

        <div className="principal-search-filters">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>

        {loading && <div className="superadmin-loading">Loading routes...</div>}

        {!loading && routes.length > 0 && (
          <div className="platform-stat-table">
            <div className="platform-stat-row heading">
              <span>Route Number</span>
              <span>Route Name</span>
              <span>Driver</span>
              <span>Pickup Points</span>
              <span>Status</span>
              <span>Submitted</span>
              <span>Actions</span>
            </div>

            {routes.map((route) => (
              <div
                className={`platform-stat-row ${selectedRoute === route.id ? "selected" : ""}`}
                key={route.id}
              >
                <span>
                  <strong>{route.routeNumber}</strong>
                </span>
                <b>{route.routeName}</b>
                <span>
                  <User size={14} style={{ display: "inline", marginRight: "4px" }} />
                  {route.driverName || "—"}
                </span>
                <span>
                  <MapPin size={14} style={{ display: "inline", marginRight: "4px" }} />
                  {route.pickupPointCount || 0} points
                </span>
                <span className={`principal-route-status ${getStatusBadgeClass(route.status)}`}>
                  {route.status.replace("_", " ")}
                </span>
                <span>
                  <small>
                    {route.submittedAt
                      ? new Date(route.submittedAt).toLocaleDateString("en-IN")
                      : "—"}
                  </small>
                </span>
                <span className="principal-route-actions">
                  <button
                    onClick={() => setSelectedRoute(selectedRoute === route.id ? null : route.id)}
                    className="role-action-button role-action-button-sm"
                  >
                    {selectedRoute === route.id ? "Hide" : "View"}
                  </button>

                  {route.status === "PENDING_APPROVAL" && (
                    <>
                      <button
                        onClick={() => handleApprove(route.id)}
                        disabled={processingRouteId === route.id}
                        className="role-action-button role-action-button-sm role-action-button-success"
                      >
                        <CheckCircle size={14} /> Approve
                      </button>
                      <button
                        onClick={() => handleRejectClick(route.id)}
                        disabled={processingRouteId === route.id}
                        className="role-action-button role-action-button-sm role-action-button-danger"
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </>
                  )}

                  {route.status === "APPROVED" && (
                    <button
                      onClick={() => handleActivateToggle(route.id, route.isActive)}
                      disabled={processingRouteId === route.id}
                      className="role-action-button role-action-button-sm"
                    >
                      {route.isActive ? "Deactivate" : "Activate"}
                    </button>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}

        {!loading && routes.length === 0 && (
          <div className="superadmin-empty">
            <Route size={32} style={{ color: "#d1d5db", marginBottom: "8px" }} />
            <p>No routes found for the selected filter</p>
            <small>Try changing the status filter</small>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="principal-pagination">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span>
              Page {page} of {pagination.totalPages}
            </span>
            <button
              disabled={page === pagination.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* Route Details Panel */}
      {routeDetails && (
        <section className="platform-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <MapPin size={19} /> Route Details - {routeDetails.routeNumber}
              </h2>
              <p>{routeDetails.routeName}</p>
            </div>
            <button
              onClick={() => {
                setSelectedRoute(null);
                setRouteDetails(null);
              }}
              className="role-action-button"
            >
              Close
            </button>
          </div>

          <div className="principal-metrics-grid">
            <div className="principal-metric-card">
              <div className="principal-metric-icon">
                <Route size={20} />
              </div>
              <div>
                <span>Route Number</span>
                <strong>{routeDetails.routeNumber}</strong>
              </div>
            </div>

            <div className="principal-metric-card">
              <div className="principal-metric-icon">
                <User size={20} />
              </div>
              <div>
                <span>Created By</span>
                <strong>{routeDetails.driverName || "Unknown"}</strong>
              </div>
            </div>

            <div className="principal-metric-card">
              <div className="principal-metric-icon">
                <MapPin size={20} />
              </div>
              <div>
                <span>Pickup Points</span>
                <strong>{routeDetails.pickupPoints?.length || 0}</strong>
              </div>
            </div>

            <div className="principal-metric-card">
              <div className="principal-metric-icon">
                <Calendar size={20} />
              </div>
              <div>
                <span>Submitted</span>
                <strong>
                  {routeDetails.submittedAt
                    ? new Date(routeDetails.submittedAt).toLocaleDateString("en-IN")
                    : "—"}
                </strong>
              </div>
            </div>
          </div>

          {routeDetails.description && (
            <div style={{ marginTop: "16px", padding: "12px", background: "#f9fafb", borderRadius: "8px" }}>
              <div style={{ fontSize: "13px", fontWeight: "600", color: "#374151", marginBottom: "4px" }}>
                Description:
              </div>
              <div style={{ fontSize: "13px", color: "#6b7280" }}>
                {routeDetails.description}
              </div>
            </div>
          )}

          {routeDetails.status === "REJECTED" && routeDetails.rejectionNotes && (
            <div style={{ marginTop: "16px", padding: "12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px" }}>
              <div style={{ fontSize: "13px", fontWeight: "600", color: "#dc2626", marginBottom: "4px" }}>
                <XCircle size={14} style={{ display: "inline", marginRight: "4px" }} />
                Rejection Reason:
              </div>
              <div style={{ fontSize: "13px", color: "#991b1b" }}>
                {routeDetails.rejectionNotes}
              </div>
            </div>
          )}

          {/* Map with pickup points */}
          {routeDetails.pickupPoints && routeDetails.pickupPoints.length > 0 && (
            <div style={{ marginTop: "16px" }}>
              <div style={{ fontSize: "14px", fontWeight: "600", color: "#374151", marginBottom: "12px" }}>
                Route Map with Pickup Points
              </div>
              <div style={{ borderRadius: "12px", overflow: "hidden", border: "1px solid #e5e7eb" }}>
                <MapContainer
                  center={[
                    routeDetails.pickupPoints[0].latitude,
                    routeDetails.pickupPoints[0].longitude,
                  ]}
                  zoom={13}
                  style={{ height: "400px", width: "100%" }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />

                  {routeDetails.pickupPoints.map((point, index) => {
                    const icon = L.divIcon({
                      className: "",
                      html: `<div style="background:#7c3aed;width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(124,58,237,0.5);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:white;">${index + 1}</div>`,
                      iconSize: [32, 32],
                      iconAnchor: [16, 16],
                    });

                    return (
                      <Marker
                        key={point.id}
                        position={[point.latitude, point.longitude]}
                        icon={icon}
                      >
                        <Popup>
                          <div style={{ padding: "4px" }}>
                            <strong style={{ fontSize: "14px" }}>
                              {index + 1}. {point.name}
                            </strong>
                            <br />
                            {point.address && (
                              <>
                                <span style={{ fontSize: "12px", color: "#666" }}>
                                  {point.address}
                                </span>
                                <br />
                              </>
                            )}
                            {point.estimatedTime && (
                              <span style={{ fontSize: "11px", color: "#999" }}>
                                ETA: {point.estimatedTime}
                              </span>
                            )}
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}

                  {/* Route line */}
                  <Polyline
                    positions={routeDetails.pickupPoints.map((p) => [
                      p.latitude,
                      p.longitude,
                    ])}
                    color="#7c3aed"
                    weight={3}
                    opacity={0.7}
                  />
                </MapContainer>
              </div>
            </div>
          )}

          {/* Pickup points list */}
          <div style={{ marginTop: "16px" }}>
            <div style={{ fontSize: "14px", fontWeight: "600", color: "#374151", marginBottom: "12px" }}>
              Pickup Points Sequence
            </div>
            <div className="principal-pickup-points-list">
              {routeDetails.pickupPoints?.map((point, index) => (
                <div key={point.id} className="principal-pickup-point-card">
                  <div className="principal-pickup-point-number">{index + 1}</div>
                  <div className="principal-pickup-point-info">
                    <strong>{point.name}</strong>
                    {point.address && <span>{point.address}</span>}
                    <small>
                      📍 {point.latitude.toFixed(6)}, {point.longitude.toFixed(6)}
                    </small>
                  </div>
                  {point.estimatedTime && (
                    <div className="principal-pickup-point-time">
                      <Clock size={14} />
                      <span>{point.estimatedTime}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="principal-modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="principal-modal" onClick={(e) => e.stopPropagation()}>
            <div className="principal-modal-header">
              <h3>Reject Route</h3>
              <button
                onClick={() => setShowRejectModal(false)}
                className="principal-modal-close"
              >
                ✕
              </button>
            </div>
            <div className="principal-modal-body">
              <p style={{ marginBottom: "12px", color: "#6b7280", fontSize: "14px" }}>
                Please provide a reason for rejecting this route. The driver will see this feedback.
              </p>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="E.g., Pickup points are too close together, Route needs more stops in the northern area..."
                rows={4}
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "1px solid #d1d5db",
                  borderRadius: "8px",
                  fontSize: "14px",
                  resize: "vertical",
                }}
              />
            </div>
            <div className="principal-modal-footer">
              <button
                onClick={() => setShowRejectModal(false)}
                className="role-action-button"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectSubmit}
                disabled={processingRouteId !== null || !rejectionReason.trim()}
                className="role-action-button role-action-button-danger"
              >
                <XCircle size={16} />
                Reject Route
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .principal-route-status {
          padding: 4px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
        }

        .principal-route-actions {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .role-action-button-sm {
          padding: 6px 12px;
          font-size: 12px;
        }

        .role-action-button-success {
          background: #16a34a;
          color: white;
        }

        .role-action-button-success:hover:not(:disabled) {
          background: #15803d;
        }

        .role-action-button-danger {
          background: #dc2626;
          color: white;
        }

        .role-action-button-danger:hover:not(:disabled) {
          background: #b91c1c;
        }

        .principal-metrics-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          margin-top: 16px;
        }

        .principal-metric-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
        }

        .principal-metric-icon {
          width: 40px;
          height: 40px;
          background: #f3f4f6;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #6b7280;
        }

        .principal-metric-card > div:last-child {
          flex: 1;
          min-width: 0;
        }

        .principal-metric-card span {
          display: block;
          font-size: 12px;
          color: #6b7280;
          margin-bottom: 4px;
        }

        .principal-metric-card strong {
          display: block;
          font-size: 16px;
          font-weight: 600;
          color: #1f2937;
        }

        .principal-pickup-points-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .principal-pickup-point-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
        }

        .principal-pickup-point-number {
          width: 32px;
          height: 32px;
          background: #7c3aed;
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 14px;
          flex-shrink: 0;
        }

        .principal-pickup-point-info {
          flex: 1;
          min-width: 0;
        }

        .principal-pickup-point-info strong {
          display: block;
          font-size: 14px;
          color: #1f2937;
          margin-bottom: 2px;
        }

        .principal-pickup-point-info span {
          display: block;
          font-size: 12px;
          color: #6b7280;
        }

        .principal-pickup-point-info small {
          display: block;
          font-size: 11px;
          color: #9ca3af;
          margin-top: 2px;
        }

        .principal-pickup-point-time {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: #f3f4f6;
          border-radius: 6px;
          font-size: 12px;
          color: #374151;
          white-space: nowrap;
        }

        .principal-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
        }

        .principal-modal {
          background: white;
          border-radius: 16px;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
          max-width: 500px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
        }

        .principal-modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px;
          border-bottom: 1px solid #e5e7eb;
        }

        .principal-modal-header h3 {
          font-size: 18px;
          font-weight: 600;
          color: #1f2937;
          margin: 0;
        }

        .principal-modal-close {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: none;
          background: #f3f4f6;
          color: #6b7280;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
        }

        .principal-modal-close:hover {
          background: #e5e7eb;
        }

        .principal-modal-body {
          padding: 20px;
        }

        .principal-modal-footer {
          display: flex;
          gap: 12px;
          justify-content: flex-end;
          padding: 20px;
          border-top: 1px solid #e5e7eb;
        }

        .platform-stat-row.selected {
          background: #f0fdf4;
          border-left: 3px solid #16a34a;
        }

        @media (max-width: 768px) {
          .principal-route-actions {
            flex-direction: column;
            width: 100%;
          }

          .principal-metrics-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}
