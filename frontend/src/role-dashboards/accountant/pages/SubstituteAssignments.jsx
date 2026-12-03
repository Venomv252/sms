import React, { useState, useEffect } from "react";
import {
  UserCheck,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Save,
  AlertCircle,
  Users,
  Calendar,
  BookOpen,
  Filter,
  RefreshCw,
  Clock,
  UserX,
} from "lucide-react";
import { apiGet, apiPost, apiPatch, apiDelete } from "../../../api.js";
import "./academic-management.css";

export default function SubstituteAssignments({ setError, setMessage }) {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    classId: "",
    substituteTeacherId: "",
    reason: "",
    notes: "",
  });
  const [filters, setFilters] = useState({
    date: "",
    classId: "",
    search: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      
      const params = new URLSearchParams();
      if (filters.date) params.append("date", filters.date);
      if (filters.classId) params.append("classId", filters.classId);

      const [assignmentsRes, classesRes, teachersRes] = await Promise.all([
        apiGet(`/substitute-assignments?${params.toString()}`).catch(err => {
          console.error("Assignments error:", err);
          return { data: { assignments: [] } };
        }),
        apiGet("/classes?limit=1000").catch(err => {
          console.error("Classes error:", err);
          return { data: { classes: [] } };
        }),
        apiGet("/teachers").catch(err => {
          console.error("Teachers error:", err);
          return { data: [] };
        }),
      ]);

      setAssignments(assignmentsRes.data?.assignments || []);
      setClasses(classesRes.data?.classes || []);
      setTeachers(teachersRes.data || []);
    } catch (err) {
      console.error("Load data error:", err);
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (assignmentData = null) => {
    if (assignmentData) {
      setEditingAssignment(assignmentData);
      setFormData({
        date: new Date(assignmentData.date).toISOString().split('T')[0],
        classId: assignmentData.class.id,
        substituteTeacherId: assignmentData.substituteTeacher.id,
        reason: assignmentData.reason,
        notes: assignmentData.notes || "",
      });
    } else {
      setEditingAssignment(null);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        classId: "",
        substituteTeacherId: "",
        reason: "",
        notes: "",
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingAssignment(null);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      classId: "",
      substituteTeacherId: "",
      reason: "",
      notes: "",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      if (editingAssignment) {
        await apiPatch(`/substitute-assignments/${editingAssignment.id}`, formData);
        setMessage("Substitute assignment updated successfully");
      } else {
        await apiPost("/substitute-assignments", formData);
        setMessage("Substitute assignment created successfully");
      }
      handleCloseModal();
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to save substitute assignment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (assignmentId, className) => {
    if (!window.confirm(`Are you sure you want to delete the substitute assignment for "${className}"?`)) {
      return;
    }

    try {
      await apiDelete(`/substitute-assignments/${assignmentId}`);
      setMessage("Substitute assignment deleted successfully");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to delete substitute assignment");
    }
  };

  const filteredAssignments = assignments.filter((assignment) => {
    if (filters.search) {
      const search = filters.search.toLowerCase();
      return (
        assignment.class.name.toLowerCase().includes(search) ||
        assignment.class.originalTeacher.name.toLowerCase().includes(search) ||
        assignment.substituteTeacher.name.toLowerCase().includes(search) ||
        assignment.reason.toLowerCase().includes(search)
      );
    }
    return true;
  });

  const stats = {
    total: filteredAssignments.length,
    today: filteredAssignments.filter(a => {
      const today = new Date().toISOString().split('T')[0];
      const assignmentDate = new Date(a.date).toISOString().split('T')[0];
      return assignmentDate === today;
    }).length,
    upcoming: filteredAssignments.filter(a => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const assignmentDate = new Date(a.date);
      return assignmentDate >= tomorrow;
    }).length,
    activeTeachers: [...new Set(filteredAssignments.map((a) => a.substituteTeacher.id))].length,
  };

  const getSelectedClass = () => {
    if (!formData.classId) return null;
    return classes.find(c => c.id === formData.classId);
  };

  const selectedClass = getSelectedClass();
  const originalTeacherId = selectedClass?.teacher?.id;

  return (
    <div>
      {/* Header */}
      <div className="academic-header">
        <div className="academic-header-content">
          <h2>Substitute Teacher Assignments</h2>
          <p>Assign substitute teachers when regular teachers are absent</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={16} /> Assign Substitute
        </button>
      </div>

      {/* Stats Cards */}
      <div className="academic-stats-grid">
        <div className="academic-stat-card">
          <div className="academic-stat-content">
            <div className="academic-stat-icon">
              <UserCheck size={24} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.total}</div>
              <div className="academic-stat-label">Total Assignments</div>
            </div>
          </div>
        </div>

        <div className="academic-stat-card">
          <div className="academic-stat-content">
            <div className="academic-stat-icon">
              <Clock size={24} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.today}</div>
              <div className="academic-stat-label">Today's Coverage</div>
            </div>
          </div>
        </div>

        <div className="academic-stat-card">
          <div className="academic-stat-content">
            <div className="academic-stat-icon">
              <Calendar size={24} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.upcoming}</div>
              <div className="academic-stat-label">Upcoming</div>
            </div>
          </div>
        </div>

        <div className="academic-stat-card">
          <div className="academic-stat-content">
            <div className="academic-stat-icon">
              <Users size={24} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.activeTeachers}</div>
              <div className="academic-stat-label">Substitute Teachers</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="academic-filters-card">
        <div className="academic-filters-header">
          <Filter size={16} />
          <h3>Filters</h3>
        </div>
        <div className="academic-filters-grid">
          <div className="academic-filter-group">
            <label className="academic-filter-label">Search</label>
            <div className="academic-search-box">
              <Search size={16} />
              <input
                type="text"
                className="academic-search-input"
                placeholder="Search classes, teachers, reasons..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
          </div>
          <div className="academic-filter-group">
            <label className="academic-filter-label">Date</label>
            <input
              type="date"
              className="academic-select"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
          </div>
          <div className="academic-filter-group">
            <label className="academic-filter-label">Class</label>
            <select
              className="academic-select"
              value={filters.classId}
              onChange={(e) => setFilters({ ...filters, classId: e.target.value })}
            >
              <option value="">All Classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} - Grade {cls.grade}-{cls.section}
                </option>
              ))}
            </select>
          </div>
          <div className="academic-filter-group">
            <button
              className="btn btn-outline"
              onClick={() => {
                setFilters({ date: "", classId: "", search: "" });
                loadData();
              }}
              style={{ width: "100%" }}
            >
              <RefreshCw size={14} /> Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Assignments Table */}
      <div className="academic-table-card">
        <div className="academic-table-header">
          <h3 className="academic-table-title">Substitute Assignments</h3>
          <span className="academic-table-count">{filteredAssignments.length}</span>
        </div>

        {loading ? (
          <div className="academic-loading">
            <RefreshCw size={24} />
            <p>Loading assignments...</p>
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="academic-empty-state">
            <UserCheck size={48} className="academic-empty-icon" />
            <h3>No Substitute Assignments</h3>
            <p>
              {filters.date || filters.classId || filters.search
                ? "Try adjusting your filters"
                : "Create your first substitute assignment"}
            </p>
            {!filters.date && !filters.classId && !filters.search && (
              <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                <Plus size={16} /> Assign Substitute
              </button>
            )}
          </div>
        ) : (
          <div className="academic-table-wrapper">
            <table className="academic-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Class</th>
                  <th>Original Teacher</th>
                  <th>Substitute Teacher</th>
                  <th>Reason</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssignments.map((assignment) => {
                  const assignmentDate = new Date(assignment.date);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  const isToday = assignmentDate.getTime() === today.getTime();
                  const isPast = assignmentDate < today;
                  
                  return (
                    <tr key={assignment.id}>
                      <td>
                        <div className="table-cell-primary">
                          {assignmentDate.toLocaleDateString('en-US', { 
                            weekday: 'short', 
                            month: 'short', 
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </div>
                        {isToday && (
                          <span className="table-badge" style={{ background: '#16a34a', color: 'white', marginTop: 4 }}>
                            Today
                          </span>
                        )}
                        {isPast && (
                          <span className="table-badge badge-purple" style={{ marginTop: 4 }}>
                            Past
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="table-cell-primary">{assignment.class.name}</div>
                        <div className="table-cell-secondary">
                          Grade {assignment.class.grade}-{assignment.class.section} · {assignment.class.subject.name}
                        </div>
                      </td>
                      <td>
                        <div className="table-cell-primary">
                          <UserX size={14} style={{ display: "inline", marginRight: 4, color: "#dc2626" }} />
                          {assignment.class.originalTeacher.name}
                        </div>
                        <div className="table-cell-secondary">{assignment.class.originalTeacher.email}</div>
                      </td>
                      <td>
                        <div className="table-cell-primary">
                          <UserCheck size={14} style={{ display: "inline", marginRight: 4, color: "#16a34a" }} />
                          {assignment.substituteTeacher.name}
                        </div>
                        <div className="table-cell-secondary">
                          {assignment.substituteTeacher.department} · {assignment.substituteTeacher.designation}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 14, color: "#334155", maxWidth: 250 }}>
                          {assignment.reason}
                        </div>
                        {assignment.notes && (
                          <div className="table-cell-secondary" style={{ marginTop: 4 }}>
                            Note: {assignment.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="btn btn-sm btn-outline"
                            onClick={() => handleOpenModal(assignment)}
                            title="Edit assignment"
                            disabled={isPast}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            className="btn btn-sm btn-outline btn-danger"
                            onClick={() => handleDelete(assignment.id, assignment.class.name)}
                            title="Delete assignment"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="academic-modal-overlay" onClick={handleCloseModal}>
          <div className="academic-modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="academic-modal-header">
              <h3 className="academic-modal-title">
                {editingAssignment ? "Edit Substitute Assignment" : "Assign Substitute Teacher"}
              </h3>
              <button className="academic-modal-close" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="academic-modal-body">
              <div className="academic-form-group">
                <label className="academic-form-label academic-form-label-required">Date</label>
                <input
                  type="date"
                  required
                  className="academic-form-input"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                />
                <p className="academic-form-hint">Select the date when the substitute teacher will cover the class</p>
              </div>

              <div className="academic-form-group">
                <label className="academic-form-label academic-form-label-required">Class</label>
                <select
                  required
                  className="academic-form-select"
                  value={formData.classId}
                  onChange={(e) => setFormData({ ...formData, classId: e.target.value, substituteTeacherId: "" })}
                  disabled={editingAssignment}
                >
                  <option value="">Select class...</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} - Grade {cls.grade}-{cls.section} ({cls.subject.name}) - Teacher: {cls.teacher.name}
                    </option>
                  ))}
                </select>
                {classes.length === 0 && (
                  <p className="academic-form-error">
                    <AlertCircle size={12} />
                    No classes available. Create classes first.
                  </p>
                )}
                {editingAssignment && (
                  <p className="academic-form-hint" style={{ color: "#64748b" }}>
                    Class cannot be changed after creation
                  </p>
                )}
              </div>

              {selectedClass && (
                <div style={{ 
                  background: "#fef2f2", 
                  border: "1px solid #fecaca", 
                  borderRadius: 6, 
                  padding: 12, 
                  marginBottom: 16 
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <UserX size={16} style={{ color: "#dc2626" }} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#991b1b" }}>
                      Absent Teacher
                    </span>
                  </div>
                  <div style={{ fontSize: 14, color: "#7f1d1d" }}>
                    {selectedClass.teacher.name} - {selectedClass.teacher.department}
                  </div>
                </div>
              )}

              <div className="academic-form-group">
                <label className="academic-form-label academic-form-label-required">Substitute Teacher</label>
                <select
                  required
                  className="academic-form-select"
                  value={formData.substituteTeacherId}
                  onChange={(e) => setFormData({ ...formData, substituteTeacherId: e.target.value })}
                >
                  <option value="">Select substitute teacher...</option>
                  {teachers
                    .filter(teacher => teacher.id !== originalTeacherId)
                    .map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.user.firstName} {teacher.user.lastName} - {teacher.department} ({teacher.designation})
                      </option>
                    ))}
                </select>
                {teachers.length === 0 && (
                  <p className="academic-form-error">
                    <AlertCircle size={12} />
                    No teachers available. Create teacher accounts first.
                  </p>
                )}
                {originalTeacherId && (
                  <p className="academic-form-hint">
                    Original teacher is excluded from the list
                  </p>
                )}
              </div>

              <div className="academic-form-group">
                <label className="academic-form-label academic-form-label-required">Reason for Absence</label>
                <select
                  required
                  className="academic-form-select"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                >
                  <option value="">Select reason...</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Personal Leave">Personal Leave</option>
                  <option value="Emergency">Emergency</option>
                  <option value="Medical Appointment">Medical Appointment</option>
                  <option value="Family Emergency">Family Emergency</option>
                  <option value="Professional Development">Professional Development</option>
                  <option value="Conference/Workshop">Conference/Workshop</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="academic-form-group">
                <label className="academic-form-label">Additional Notes</label>
                <textarea
                  className="academic-form-textarea"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Any additional information or instructions for the substitute teacher (optional)"
                  rows={3}
                />
              </div>

              <div className="academic-form-actions">
                <button type="button" className="btn btn-outline" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || classes.length === 0 || teachers.length === 0}
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={14} /> Saving...
                    </>
                  ) : (
                    <>
                      <Save size={14} /> {editingAssignment ? "Update" : "Assign"} Substitute
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
