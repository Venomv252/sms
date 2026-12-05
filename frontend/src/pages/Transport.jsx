import React, { useState, useEffect } from "react";
import { AlertCircle, Bus } from "lucide-react";
import { apiGet } from "../api.js";
import { Modal } from "../Layout.jsx";

export default function Transport({ showToast }) {
  const [stopChangeModal, setStopChangeModal] = useState(false);
  const [delayModal, setDelayModal] = useState(false);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [routeAssignment, setRouteAssignment] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const studentRes = await apiGet("/students/me");
        const studentData = studentRes.data || studentRes;
        
        // Get the first active route assignment
        const assignment = studentData.routeAssignments?.[0] || null;
        
        setStudent(studentData);
        setRouteAssignment(assignment);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load transport data:", err);
        setError(err.message || "Failed to load transport data");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <div className="spinner" style={{ margin: "0 auto 16px" }}></div>
          <p>Loading transport information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="breadcrumb">Campus & Operations • Transport & Commute</div>
        <h1 className="page-title">School Bus & Daily Transport Tracking</h1>
        <div style={{ padding: "60px 0", textAlign: "center" }}>
          <AlertCircle size={48} style={{ color: "#e74c3c", marginBottom: "16px" }} />
          <p style={{ color: "#666", marginBottom: "16px" }}>{error}</p>
          <button className="green-button btn" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const studentName = student?.user 
    ? `${student.user.firstName} ${student.user.lastName}`
    : "Student";
  
  const schoolName = student?.user?.school?.name || "School";
  
  // Check if student has transport assignment
  const hasTransport = routeAssignment !== null;
  const route = routeAssignment?.route;
  const pickupPoint = routeAssignment?.pickupPoint;
  const allPickupPoints = route?.pickupPoints || [];

  // No transport assigned
  if (!hasTransport) {
    return (
      <div className="page-container">
        <div className="breadcrumb">Campus & Operations • Transport & Commute</div>
        <h1 className="page-title">School Bus & Daily Transport Tracking</h1>
        <div style={{ padding: "60px 0", textAlign: "center" }}>
          <Bus size={64} style={{ color: "#ccc", marginBottom: "16px" }} />
          <h3 style={{ color: "#555", marginBottom: "8px" }}>No Transport Assigned</h3>
          <p style={{ color: "#999", marginBottom: "24px" }}>
            You are not currently assigned to any school bus route.
          </p>
          <button 
            className="green-button btn" 
            onClick={() => showToast("Transport request submitted! The transport office will contact you.")}
          >
            Request Transport Service
          </button>
        </div>
      </div>
    );
  }

  // Helper to find student's pickup point position
  const studentPickupIndex = allPickupPoints.findIndex(p => p.id === pickupPoint?.id);

  return (
    <div className="page-container">
      <div className="breadcrumb">Campus & Operations &nbsp;›&nbsp; Transport & Commute</div>
      <div className="page-header-row" style={{ flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 className="page-title">School Bus & Daily Transport Tracking</h1>
          <p className="page-subtitle">Monitor your bus route, pickup schedule, and daily commute information.</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="outline-btn btn" onClick={() => setStopChangeModal(true)}>📍 Request Stop Change</button>
          <button className="btn" style={{ background: "#fff0f0", color: "#d63333", border: "1px solid #ffd0d0", borderRadius: 20 }} onClick={() => setDelayModal(true)}>🚨 Report Bus Issue</button>
        </div>
      </div>

      {/* Status bar */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        <span className="badge-chip green" style={{ fontSize: 12 }}>● Route {route.routeNumber} • {route.status}</span>
        <span style={{ fontSize: 12, color: "#555" }}>
          🚏 Your Stop: {pickupPoint.name} {pickupPoint.estimatedTime && `• ${pickupPoint.estimatedTime}`}
        </span>
      </div>

      {/* Info Cards */}
      <div className="transport-stats-grid">
        <div className="transport-stat">
          <div className="transport-stat-label">ASSIGNED ROUTE</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
            <span style={{ fontSize: 22 }}>🚌</span>
            <div>
              <strong style={{ fontSize: 18 }}>Route {route.routeNumber}</strong>
              <div style={{ fontSize: 11, color: "#777" }}>{route.routeName}</div>
            </div>
          </div>
          <div style={{ fontSize: 11, color: "#555", marginTop: 6 }}>
            {route.startPoint} → {route.endPoint}
          </div>
          {route.distance && (
            <div style={{ fontSize: 11, color: "#087f5b" }}>
              Distance: {route.distance.toFixed(1)} km
              {route.duration && ` • ${Math.round(route.duration)} min`}
            </div>
          )}
        </div>

        <div className="transport-stat">
          <div className="transport-stat-label">YOUR PICKUP POINT</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
            <span style={{ fontSize: 22 }}>📍</span>
            <div>
              <strong style={{ fontSize: 16 }}>{pickupPoint.name}</strong>
              <div style={{ fontSize: 11, color: "#777" }}>Stop #{pickupPoint.sequence}</div>
            </div>
          </div>
          <div style={{ fontSize: 11, color: "#555", marginTop: 6 }}>{pickupPoint.address}</div>
          {pickupPoint.estimatedTime && (
            <div style={{ fontSize: 11, color: "#087f5b", marginTop: 4 }}>
              Estimated Time: {pickupPoint.estimatedTime}
            </div>
          )}
        </div>

        <div className="transport-stat">
          <div className="transport-stat-label">ROUTE INFO</div>
          <div style={{ marginTop: 8, fontSize: 12 }}>
            <div style={{ marginBottom: 4 }}>
              <strong>Total Stops:</strong> {allPickupPoints.length}
            </div>
            <div style={{ marginBottom: 4 }}>
              <strong>Your Position:</strong> Stop {pickupPoint.sequence} of {allPickupPoints.length}
            </div>
            {route.isPublished ? (
              <div style={{ color: "#087f5b" }}>✓ Route Published</div>
            ) : (
              <div style={{ color: "#e67700" }}>⚠ Route Pending Approval</div>
            )}
          </div>
        </div>

        <div className="transport-stat">
          <div className="transport-stat-label">SCHOOL DETAILS</div>
          <div style={{ marginTop: 8, fontSize: 12 }}>
            <strong style={{ fontSize: 14 }}>{schoolName}</strong>
            <div style={{ fontSize: 11, color: "#777", marginTop: 4 }}>
              Student: {studentName}
            </div>
            <div style={{ fontSize: 11, color: "#777" }}>
              Roll: {student.rollNumber}
            </div>
            <div style={{ fontSize: 11, color: "#777" }}>
              Class: {student.grade}-{student.section}
            </div>
          </div>
        </div>
      </div>

      <div className="transport-layout">
        {/* Left */}
        <div>
          {/* Route Timeline */}
          <div className="panel" style={{ marginBottom: 18 }}>
            <div className="panel-heading compact">
              <div>
                <h2>🚏 Route Timeline & All Stops</h2>
                <p>All pickup points along your bus route</p>
              </div>
              <span className="badge-chip" style={{ fontSize: 11 }}>{allPickupPoints.length} Stops</span>
            </div>
            <div style={{ marginTop: 16 }}>
              {allPickupPoints.length === 0 ? (
                <p style={{ textAlign: "center", color: "#999", padding: "20px 0" }}>
                  No pickup points defined for this route
                </p>
              ) : (
                allPickupPoints.map((stop, i) => {
                  const isYourStop = stop.id === pickupPoint.id;
                  const isFirst = i === 0;
                  const isLast = i === allPickupPoints.length - 1;
                  
                  return (
                    <div 
                      key={stop.id} 
                      className={`stop-row${isYourStop ? " your-stop" : ""}${isLast ? " destination-stop" : ""}`}
                    >
                      <div className={`stop-num ${isLast ? "dest" : isYourStop ? "yours" : ""}`}>
                        {stop.sequence}
                      </div>
                      <div style={{ flex: 1 }}>
                        <strong style={{ fontSize: 13 }}>{stop.name}</strong>
                        {isYourStop && (
                          <span style={{ 
                            background: "#dff9ef", 
                            color: "#087f5b", 
                            fontSize: 10, 
                            fontWeight: 700, 
                            padding: "2px 6px", 
                            borderRadius: 5, 
                            marginLeft: 8 
                          }}>
                            Your Pickup Stop
                          </span>
                        )}
                        {isFirst && (
                          <span style={{ 
                            background: "#fff4e0", 
                            color: "#e67700", 
                            fontSize: 10, 
                            fontWeight: 700, 
                            padding: "2px 6px", 
                            borderRadius: 5, 
                            marginLeft: 8 
                          }}>
                            Route Start
                          </span>
                        )}
                        {isLast && (
                          <span style={{ 
                            background: "#dde8ff", 
                            color: "#1971c2", 
                            fontSize: 10, 
                            fontWeight: 700, 
                            padding: "2px 6px", 
                            borderRadius: 5, 
                            marginLeft: 8 
                          }}>
                            Destination
                          </span>
                        )}
                        <div style={{ fontSize: 11, color: "#777", marginTop: 3 }}>
                          {stop.address}
                        </div>
                      </div>
                      <div style={{ textAlign: "right", fontSize: 12 }}>
                        {stop.estimatedTime && (
                          <div>
                            <strong>{stop.estimatedTime}</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Route Details */}
          <div className="panel">
            <div className="panel-heading compact">
              <h2>📋 Route Details</h2>
            </div>
            <div style={{ marginTop: 16 }}>
              <table className="report-table">
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Route Number</td>
                    <td>{route.routeNumber}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Route Name</td>
                    <td>{route.routeName}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Start Point</td>
                    <td>{route.startPoint}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>End Point</td>
                    <td>{route.endPoint}</td>
                  </tr>
                  {route.distance && (
                    <tr>
                      <td style={{ fontWeight: 600 }}>Distance</td>
                      <td>{route.distance.toFixed(1)} km</td>
                    </tr>
                  )}
                  {route.duration && (
                    <tr>
                      <td style={{ fontWeight: 600 }}>Estimated Duration</td>
                      <td>{Math.round(route.duration)} minutes</td>
                    </tr>
                  )}
                  <tr>
                    <td style={{ fontWeight: 600 }}>Status</td>
                    <td>
                      <span className={`badge-chip ${route.status === 'ACTIVE' ? 'green' : ''}`}>
                        {route.status}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Published</td>
                    <td>{route.isPublished ? "Yes" : "No"}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right */}
        <div>
          {/* Contact Transport Office */}
          <div className="panel" style={{ marginBottom: 14 }}>
            <div className="panel-heading compact">
              <h3 style={{ fontSize: 13 }}>📞 Contact Transport Office</h3>
            </div>
            <div style={{ marginTop: 14 }}>
              <p style={{ fontSize: 12, color: "#777", marginBottom: 12 }}>
                For transport-related queries, route changes, or emergencies, contact the transport office.
              </p>
              <button 
                className="green-button btn" 
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => showToast("Calling transport office...")}
              >
                📞 Call Transport Office
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="panel" style={{ marginBottom: 14 }}>
            <h3 style={{ fontSize: 13, marginBottom: 12 }}>⚡ Quick Actions</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <button 
                className="outline-btn btn" 
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => setStopChangeModal(true)}
              >
                📍 Request Stop Change
              </button>
              <button 
                className="outline-btn btn" 
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => setDelayModal(true)}
              >
                🚨 Report Issue
              </button>
              <button 
                className="outline-btn btn" 
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => showToast("Downloading route map...")}
              >
                🗺️ Download Route Map
              </button>
            </div>
          </div>

          {/* Important Information */}
          <div className="panel">
            <h3 style={{ fontSize: 13, marginBottom: 12 }}>ℹ️ Important Information</h3>
            <div style={{ fontSize: 12, color: "#555", lineHeight: 1.6 }}>
              <p style={{ marginBottom: 8 }}>
                • Be at your pickup point 5 minutes before scheduled time
              </p>
              <p style={{ marginBottom: 8 }}>
                • Carry your student ID card for verification
              </p>
              <p style={{ marginBottom: 8 }}>
                • Report any delays or issues immediately
              </p>
              <p style={{ marginBottom: 8 }}>
                • Stop changes require 24-hour notice
              </p>
              <p>
                • Emergency contact: Transport Office
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stop Change Modal */}
      {stopChangeModal && (
        <Modal title="Request Stop Change" onClose={() => setStopChangeModal(false)}>
          <p className="modal-desc">Submit a request to change your designated bus stop. Changes require approval from the transport office.</p>
          <label className="field-label">Request Type</label>
          <select className="modal-input">
            <option>Permanent Stop Change</option>
            <option>Temporary (1–5 days)</option>
            <option>Add New Stop</option>
          </select>
          <label className="field-label">New Stop Address</label>
          <input className="modal-input" placeholder="Enter new pickup/drop-off address..." />
          <label className="field-label">Effective Date</label>
          <input type="date" className="modal-input" />
          <label className="field-label">Reason</label>
          <textarea className="modal-textarea" placeholder="Brief reason for the stop change..." />
          <div className="modal-actions">
            <button className="modal-btn-secondary" onClick={() => setStopChangeModal(false)}>Cancel</button>
            <button className="modal-btn-primary" onClick={() => { 
              setStopChangeModal(false); 
              showToast("✓ Stop change request submitted! The transport office will review your request."); 
            }}>
              Submit Request
            </button>
          </div>
        </Modal>
      )}

      {/* Delay Report Modal */}
      {delayModal && (
        <Modal title="Report Bus Issue" onClose={() => setDelayModal(false)}>
          <p className="modal-desc">Report a bus delay, no-show, or safety concern to the Transport Office immediately.</p>
          <label className="field-label">Issue Type</label>
          <select className="modal-input">
            <option>Bus delayed more than 15 minutes</option>
            <option>Bus did not arrive</option>
            <option>Driver not at stop</option>
            <option>Safety concern on bus</option>
            <option>Route deviation noticed</option>
            <option>Other</option>
          </select>
          <label className="field-label">Current Location</label>
          <input className="modal-input" placeholder="Where are you now?" />
          <label className="field-label">Additional Details</label>
          <textarea className="modal-textarea" placeholder="Describe what happened..." />
          <div className="modal-actions">
            <button className="modal-btn-secondary" onClick={() => setDelayModal(false)}>Cancel</button>
            <button className="modal-btn-primary" style={{ background: "#d63333" }} onClick={() => { 
              setDelayModal(false); 
              showToast("🚨 Issue report sent to Transport Office!"); 
            }}>
              🚨 Send Report
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
