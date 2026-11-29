import React, { useEffect, useState } from "react";
import {
  Users,
  Bus,
  MapPin,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  UserPlus,
  X,
} from "lucide-react";
import { apiGet, apiPost, apiPatch, apiDelete } from "../../../api.js";

export default function StudentTransportAssignments({ setError, setMessage }) {
  const [assignments, setAssignments] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [filters, setFilters] = useState({
    routeId: "",
    grade: "",
    section: "",
    search: "",
  });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    studentId: "",
    routeId: "",
    pickupPointId: "",
  });
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [pickupPoints, setPickupPoints] = useState([]);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [processing, setProcessing] = useState(false);

  const loadAssignments = async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        ...(filters.routeId && { routeId: filters.routeId }),
        ...(filters.grade && { grade: filters.grade }),
        ...(filters.section && { section: filters.section }),
        ...(filters.search && { search: filters.search }),
      });

      const data = await apiGet(`/principal/transport/student-assignments?${params}`);
      setAssignments(data.assignments || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message || "Unable to load assignments");
    } finally {
      setLoading(false);
    }
  };

  const loadRoutes = async () => {
    try {
      const data = await apiGet("/principal/transport/routes?status=APPROVED");
      setRoutes(data.routes || []);
    } catch (err) {
      console.error("Failed to load routes:", err);
    }
  };

  const loadStudents = async () => {
    try {
      // This endpoint should return students without active transport assignments
      const data = await apiGet("/principal/students?limit=1000");
      setStudents(data.students || []);
    } catch (err) {
      console.error("Failed to load students:", err);
    }
  };

  const loadPickupPoints = async (routeId) => {
    try {
      const data = await apiGet(`/principal/transport/routes/${routeId}`);
      setPickupPoints(data.route?.pickupPoints || []);
      setSelectedRoute(data.route);
    } catch (err) {
      setError("Failed to load pickup points");
    }
  };

  const handleCreateClick = () => {
    setFormData({ studentId: "", routeId: "", pickupPointId: "" });
    setPickupPoints([]);
    setSelectedRoute(null);
    setShowCreateModal(true);
  };

  const handleEditClick = (assignment) => {
    setEditingAssignment(assignment);
    setFormData({
      studentId: assignment.studentId,
      routeId: assignment.routeId,
      pickupPointId: assignment.pickupPointId,
    });
    loadPickupPoints(assignment.routeId);
    setShowEditModal(true);
  };

  const handleDeleteClick = async (assignmentId) => {
    if (!window.confirm("Remove this student's transport assignment?")) {
      return;
    }

    try {
      await apiDelete(`/principal/transport/student-assignments/${assignmentId}`);
      setMessage("Assignment removed successfully");
      loadAssignments();
    } catch (err) {
      setError(err.message || "Failed to remove assignment");
    }
  };

  const handleRouteChange = (routeId) => {
    setFormData({ ...formData, routeId, pickupPointId: "" });
    if (routeId) {
      loadPickupPoints(routeId);
    } else {
      setPickupPoints([]);
      setSelectedRoute(null);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formData.studentId || !formData.routeId || !formData.pickupPointId) {
      setError("All fields are required");
      return;
    }

    setProcessing(true);
    try {
      await apiPost("/principal/transport/student-assignments", formData);
      setMessage("Student assigned to transport successfully");
      setShowCreateModal(false);
      loadAssignments();
    } catch (err) {
      setError(err.message || "Failed to create assignment");
    } finally {
      setProcessing(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!formData.pickupPointId) {
      setError("Pickup point is required");
      return;
    }

    setProcessing(true);
    try {
      await apiPatch(`/principal/transport/student-assignments/${editingAssignment.id}`, {
        pickupPointId: formData.pickupPointId,
      });
      setMessage("Assignment updated successfully");
      setShowEditModal(false);
      loadAssignments();
    } catch (err) {
      setError(err.message || "Failed to update assignment");
    } finally {
      setProcessing(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [filters, page]);

  useEffect(() => {
    loadRoutes();
    loadStudents();
  }, []);

  const availableStudents = students.filter(
    (student) =>
      !assignments.some((assignment) => assignment.studentId === student.id)
  );

  const assignedCount = assignments.length;
  const activeRoutes = [...new Set(assignments.map((a) => a.routeId))].length;

  return (
    <>
      <section className="platform-page-intro">
        <div>
          <h2>Student Transport Assignments</h2>
          <p>
            Assign students to approved routes and pickup points. Manage transport allocations for the school.
          </p>
        </div>
        <button onClick={handleCreateClick} className="role-action-button">
          <UserPlus size={18} />
          Assign Student
        </button>
      </section>

      <section className="superadmin-overview superadmin-kpis">
        <article>
          <Users />
          <span>Total Assignments</span>
          <strong>{assignedCount}</strong>
          <small>Students using transport</small>
        </article>

        <article>
          <Bus />
          <span>Active Routes</span>
          <strong className="text-success">{activeRoutes}</strong>
          <small>Routes in use</small>
        </article>

        <article>
          <MapPin />
          <span>Available Routes</span>
          <strong>{routes.length}</strong>
          <small>Approved routes</small>
        </article>

        <article>
          <UserPlus />
          <span>Unassigned</span>
          <strong className="text-warning">{availableStudents.length}</strong>
          <small>Students available</small>
        </article>
      </section>

      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2>
              <Users size={19} /> Assignment Management
            </h2>
            <p>Filter and manage student transport assignments</p>
          </div>
        </div>

        {/* Filters */}
        <div className="principal-assignment-filters">
          <div className="principal-filter-row">
            <div className="principal-filter-group">
              <label>
                <Search size={14} />
                Search Student
              </label>
              <input
                type="text"
                placeholder="Name or roll number..."
                value={filters.search}
                onChange={(e) => {
                  setFilters({ ...filters, search: e.target.value });
                  setPage(1);
                }}
              />
            </div>

            <div className="principal-filter-group">
              <label>
                <Bus size={14} />
                Route
              </label>
              <select
                value={filters.routeId}
                onChange={(e) => {
                  setFilters({ ...filters, routeId: e.target.value });
                  setPage(1);
                }}
              >
                <option value="">All Routes</option>
                {routes.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.routeName}
                  </option>
                ))}
              </select>
            </div>

            <div className="principal-filter-group">
              <label>
                <Filter size={14} />
                Grade
              </label>
              <input
                type="text"
                placeholder="e.g., 10"
                value={filters.grade}
                onChange={(e) => {
                  setFilters({ ...filters, grade: e.target.value });
                  setPage(1);
                }}
              />
            </div>

            <div className="principal-filter-group">
              <label>
                <Filter size={14} />
                Section
              </label>
              <input
                type="text"
                placeholder="e.g., A"
                value={filters.section}
                onChange={(e) => {
                  setFilters({ ...filters, section: e.target.value });
                  setPage(1);
                }}
              />
            </div>

            {(filters.search || filters.routeId || filters.grade || filters.section) && (
              <button
                onClick={() => {
                  setFilters({ routeId: "", grade: "", section: "", search: "" });
                  setPage(1);
                }}
                className="principal-filter-clear"
              >
                <X size={14} />
                Clear
              </button>
            )}
          </div>
        </div>

        {loading && <div className="superadmin-loading">Loading assignments...</div>}

        {!loading && assignments.length > 0 && (
          <div className="platform-stat-table">
            <div className="platform-stat-row heading">
              <span>Student</span>
              <span>Grade / Section</span>
              <span>Route</span>
              <span>Pickup Point</span>
              <span>Assigned Date</span>
              <span>Actions</span>
            </div>

            {assignments.map((assignment) => (
              <div className="platform-stat-row" key={assignment.id}>
                <span>
                  <strong>{assignment.studentName}</strong>
                  <small style={{ display: "block", color: "#9ca3af", fontSize: "11px" }}>
                    Roll: {assignment.studentRollNumber}
                  </small>
                </span>
                <span>
                  <b>{assignment.studentGrade}</b> / {assignment.studentSection}
                </span>
                <span>
                  <Bus size={14} style={{ display: "inline", marginRight: "4px" }} />
                  {assignment.routeName}
                </span>
                <span>
                  <MapPin size={14} style={{ display: "inline", marginRight: "4px" }} />
                  {assignment.pickupPointName}
                </span>
                <span>
                  <small>
                    {new Date(assignment.assignedAt).toLocaleDateString("en-IN")}
                  </small>
                </span>
                <span className="principal-assignment-actions">
                  <button
                    onClick={() => handleEditClick(assignment)}
                    className="role-action-button role-action-button-sm"
                  >
                    <Edit size={14} /> Edit
                  </button>
                  <button
                    onClick={() => handleDeleteClick(assignment.id)}
                    className="role-action-button role-action-button-sm role-action-button-danger"
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </span>
              </div>
            ))}
          </div>
        )}

        {!loading && assignments.length === 0 && (
          <div className="superadmin-empty">
            <Users size={32} style={{ color: "#d1d5db", marginBottom: "8px" }} />
            <p>No assignments found</p>
            <small>
              {filters.search || filters.routeId || filters.grade || filters.section
                ? "Try adjusting your filters"
                : "Click 'Assign Student' to create the first assignment"}
            </small>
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

      {/* Create Assignment Modal */}
      {showCreateModal && (
        <div className="principal-modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="principal-modal" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleCreateSubmit}>
              <div className="principal-modal-header">
                <h3>Assign Student to Transport</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="principal-modal-close"
                >
                  ✕
                </button>
              </div>

              <div className="principal-modal-body">
                {/* Student Selection */}
                <div className="principal-form-group">
                  <label>
                    Student <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <select
                    value={formData.studentId}
                    onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                    required
                  >
                    <option value="">Select student...</option>
                    {availableStudents.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.firstName} {student.lastName} - Grade {student.grade}{" "}
                        {student.section} (Roll: {student.rollNumber})
                      </option>
                    ))}
                  </select>
                  <small style={{ color: "#6b7280", fontSize: "12px", marginTop: "4px", display: "block" }}>
                    Only showing students without transport assignments
                  </small>
                </div>

                {/* Route Selection */}
                <div className="principal-form-group">
                  <label>
                    Route <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <select
                    value={formData.routeId}
                    onChange={(e) => handleRouteChange(e.target.value)}
                    required
                  >
                    <option value="">Select route...</option>
                    {routes.map((route) => (
                      <option key={route.id} value={route.id}>
                        {route.routeName} ({route.routeNumber})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Pickup Point Selection */}
                <div className="principal-form-group">
                  <label>
                    Pickup Point <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <select
                    value={formData.pickupPointId}
                    onChange={(e) => setFormData({ ...formData, pickupPointId: e.target.value })}
                    required
                    disabled={!formData.routeId}
                  >
                    <option value="">
                      {formData.routeId ? "Select pickup point..." : "Select a route first"}
                    </option>
                    {pickupPoints.map((point, index) => (
                      <option key={point.id} value={point.id}>
                        {index + 1}. {point.name}
                        {point.estimatedTime && ` (ETA: ${point.estimatedTime})`}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedRoute && (
                  <div className="principal-route-info">
                    <div className="principal-route-info-header">
                      <Bus size={16} />
                      <span>Selected Route Details</span>
                    </div>
                    <div className="principal-route-info-content">
                      <div>
                        <small>Route Number</small>
                        <strong>{selectedRoute.routeNumber}</strong>
                      </div>
                      <div>
                        <small>Pickup Points</small>
                        <strong>{pickupPoints.length}</strong>
                      </div>
                      <div>
                        <small>Status</small>
                        <strong className="text-success">
                          {selectedRoute.isActive ? "Active" : "Inactive"}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="principal-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="role-action-button"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="role-action-button role-action-button-success"
                >
                  <UserPlus size={16} />
                  {processing ? "Assigning..." : "Assign Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Assignment Modal */}
      {showEditModal && editingAssignment && (
        <div className="principal-modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="principal-modal" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleEditSubmit}>
              <div className="principal-modal-header">
                <h3>Edit Transport Assignment</h3>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="principal-modal-close"
                >
                  ✕
                </button>
              </div>

              <div className="principal-modal-body">
                {/* Student Info (readonly) */}
                <div className="principal-form-group">
                  <label>Student</label>
                  <div className="principal-readonly-field">
                    {editingAssignment.studentName} - Grade {editingAssignment.studentGrade}{" "}
                    {editingAssignment.studentSection}
                  </div>
                </div>

                {/* Route Info (readonly) */}
                <div className="principal-form-group">
                  <label>Route</label>
                  <div className="principal-readonly-field">
                    {editingAssignment.routeName}
                  </div>
                  <small style={{ color: "#6b7280", fontSize: "12px", marginTop: "4px", display: "block" }}>
                    Cannot change route. Remove and create new assignment instead.
                  </small>
                </div>

                {/* Pickup Point Selection */}
                <div className="principal-form-group">
                  <label>
                    Pickup Point <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <select
                    value={formData.pickupPointId}
                    onChange={(e) => setFormData({ ...formData, pickupPointId: e.target.value })}
                    required
                  >
                    {pickupPoints.map((point, index) => (
                      <option key={point.id} value={point.id}>
                        {index + 1}. {point.name}
                        {point.estimatedTime && ` (ETA: ${point.estimatedTime})`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="principal-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="role-action-button"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="role-action-button role-action-button-success"
                >
                  <Edit size={16} />
                  {processing ? "Updating..." : "Update Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .principal-assignment-filters {
          margin-bottom: 20px;
        }

        .principal-filter-row {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          align-items: flex-end;
        }

        .principal-filter-group {
          flex: 1;
          min-width: 200px;
        }

        .principal-filter-group label {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 600;
          color: #374151;
          margin-bottom: 6px;
        }

        .principal-filter-group input,
        .principal-filter-group select {
          width: 100%;
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          font-size: 14px;
        }

        .principal-filter-group input:focus,
        .principal-filter-group select:focus {
          outline: none;
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .principal-filter-clear {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 10px 16px;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          background: white;
          color: #6b7280;
          font-size: 14px;
          cursor: pointer;
          white-space: nowrap;
        }

        .principal-filter-clear:hover {
          background: #f9fafb;
          border-color: #9ca3af;
        }

        .principal-assignment-actions {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .principal-form-group {
          margin-bottom: 20px;
        }

        .principal-form-group label {
          display: block;
          font-size: 14px;
          font-weight: 600;
          color: #374151;
          margin-bottom: 8px;
        }

        .principal-form-group select,
        .principal-form-group input {
          width: 100%;
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          font-size: 14px;
        }

        .principal-form-group select:focus,
        .principal-form-group input:focus {
          outline: none;
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .principal-readonly-field {
          padding: 10px 12px;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-size: 14px;
          color: #374151;
        }

        .principal-route-info {
          margin-top: 16px;
          padding: 16px;
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          border-radius: 8px;
        }

        .principal-route-info-header {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          font-weight: 600;
          color: #16a34a;
          margin-bottom: 12px;
        }

        .principal-route-info-content {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }

        .principal-route-info-content > div {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .principal-route-info-content small {
          font-size: 11px;
          color: #15803d;
        }

        .principal-route-info-content strong {
          font-size: 14px;
          color: #166534;
        }

        @media (max-width: 768px) {
          .principal-filter-row {
            flex-direction: column;
          }

          .principal-filter-group {
            width: 100%;
          }

          .principal-assignment-actions {
            flex-direction: column;
            width: 100%;
          }

          .principal-route-info-content {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}
