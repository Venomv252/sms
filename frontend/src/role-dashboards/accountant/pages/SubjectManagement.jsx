import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Save,
  AlertCircle,
  Users,
  GraduationCap,
  Award,
  Filter,
  RefreshCw,
  CheckCircle,
  BookMarked,
} from "lucide-react";
import { apiGet, apiPost, apiPatch, apiDelete } from "../../../api.js";
import "./academic-management.css";

export default function SubjectManagement({ setError, setMessage }) {
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    teacherId: "",
    credits: 1,
  });
  const [filters, setFilters] = useState({
    teacherId: "",
    search: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.teacherId) params.append("teacherId", filters.teacherId);

      const [subjectsRes, teachersRes] = await Promise.all([
        apiGet(`/subjects?${params.toString()}`),
        apiGet("/teachers"),
      ]);

      setSubjects(subjectsRes.data?.subjects || []);
      setTeachers(teachersRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (subjectData = null) => {
    if (subjectData) {
      setEditingSubject(subjectData);
      setFormData({
        name: subjectData.name,
        code: subjectData.code,
        description: subjectData.description || "",
        teacherId: subjectData.teacher.id,
        credits: subjectData.credits,
      });
    } else {
      setEditingSubject(null);
      setFormData({
        name: "",
        code: "",
        description: "",
        teacherId: "",
        credits: 1,
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingSubject(null);
    setFormData({
      name: "",
      code: "",
      description: "",
      teacherId: "",
      credits: 1,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      if (editingSubject) {
        await apiPatch(`/subjects/${editingSubject.id}`, formData);
        setMessage("Subject updated successfully");
      } else {
        await apiPost("/subjects", formData);
        setMessage("Subject created successfully");
      }
      handleCloseModal();
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to save subject");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (subjectId, subjectName) => {
    if (!window.confirm(`Are you sure you want to delete "${subjectName}"?`)) {
      return;
    }

    try {
      await apiDelete(`/subjects/${subjectId}`);
      setMessage("Subject deleted successfully");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to delete subject");
    }
  };

  const filteredSubjects = subjects.filter((subject) => {
    if (filters.search) {
      const search = filters.search.toLowerCase();
      return (
        subject.name.toLowerCase().includes(search) ||
        subject.code.toLowerCase().includes(search) ||
        subject.teacher.name.toLowerCase().includes(search)
      );
    }
    return true;
  });

  const stats = {
    total: filteredSubjects.length,
    teachers: [...new Set(filteredSubjects.map((s) => s.teacher.id))].length,
    totalClasses: filteredSubjects.reduce((sum, s) => sum + s.stats.classes, 0),
    avgCredits:
      filteredSubjects.length > 0
        ? (filteredSubjects.reduce((sum, s) => sum + s.credits, 0) / filteredSubjects.length).toFixed(1)
        : 0,
  };

  return (
    <div>
      {/* Header */}
      <div className="academic-header">
        <div className="academic-header-content">
          <h2>Subject Management</h2>
          <p>Create and manage subjects, assign to teachers</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={16} /> Create New Subject
        </button>
      </div>

      {/* Stats Cards */}
      <div className="academic-stats-grid">
        <div className="academic-stat-card">
          <div className="academic-stat-content">
            <div className="academic-stat-icon">
              <BookMarked size={24} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.total}</div>
              <div className="academic-stat-label">Total Subjects</div>
            </div>
          </div>
        </div>

        <div className="academic-stat-card">
          <div className="academic-stat-content">
            <div className="academic-stat-icon">
              <Users size={24} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.teachers}</div>
              <div className="academic-stat-label">Teaching Staff</div>
            </div>
          </div>
        </div>

        <div className="academic-stat-card">
          <div className="academic-stat-content">
            <div className="academic-stat-icon">
              <GraduationCap size={24} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.totalClasses}</div>
              <div className="academic-stat-label">Total Classes</div>
            </div>
          </div>
        </div>

        <div className="academic-stat-card">
          <div className="academic-stat-content">
            <div className="academic-stat-icon">
              <Award size={24} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.avgCredits}</div>
              <div className="academic-stat-label">Avg. Credits</div>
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
                placeholder="Search subjects, codes, teachers..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
          </div>
          <div className="academic-filter-group">
            <label className="academic-filter-label">Teacher</label>
            <select
              className="academic-select"
              value={filters.teacherId}
              onChange={(e) => setFilters({ ...filters, teacherId: e.target.value })}
            >
              <option value="">All Teachers</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.user.firstName} {teacher.user.lastName}
                </option>
              ))}
            </select>
          </div>
          <div className="academic-filter-group">
            <button
              className="btn btn-outline"
              onClick={() => {
                setFilters({ teacherId: "", search: "" });
                loadData();
              }}
              style={{ width: "100%" }}
            >
              <RefreshCw size={14} /> Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Subjects Table */}
      <div className="academic-table-card">
        <div className="academic-table-header">
          <h3 className="academic-table-title">Subjects</h3>
          <span className="academic-table-count">{filteredSubjects.length}</span>
        </div>

        {loading ? (
          <div className="academic-loading">
            <RefreshCw size={24} />
            <p>Loading subjects...</p>
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="academic-empty-state">
            <BookMarked size={48} className="academic-empty-icon" />
            <h3>No Subjects Found</h3>
            <p>
              {filters.teacherId || filters.search
                ? "Try adjusting your filters"
                : "Create your first subject to get started"}
            </p>
            {!filters.teacherId && !filters.search && (
              <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                <Plus size={16} /> Create Subject
              </button>
            )}
          </div>
        ) : (
          <div className="academic-table-wrapper">
            <table className="academic-table">
              <thead>
                <tr>
                  <th>Subject Name</th>
                  <th>Code</th>
                  <th>Teacher</th>
                  <th style={{ textAlign: "center" }}>Credits</th>
                  <th style={{ textAlign: "center" }}>Classes</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.map((subject) => (
                  <tr key={subject.id}>
                    <td>
                      <div className="table-cell-primary">{subject.name}</div>
                      {subject.description && (
                        <div className="table-cell-secondary">{subject.description}</div>
                      )}
                    </td>
                    <td>
                      <span className="table-badge badge-blue">{subject.code}</span>
                    </td>
                    <td>
                      <div className="table-cell-primary">{subject.teacher.name}</div>
                      <div className="table-cell-secondary">{subject.teacher.department}</div>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <span className="table-badge badge-yellow">
                        <Award size={12} style={{ display: "inline", marginRight: 4 }} />
                        {subject.credits}
                      </span>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: "#64748b" }}>{subject.stats.classes}</span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => handleOpenModal(subject)}
                          title="Edit subject"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-sm btn-outline btn-danger"
                          onClick={() => handleDelete(subject.id, subject.name)}
                          title="Delete subject"
                          disabled={subject.stats.classes > 0}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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
                {editingSubject ? "Edit Subject" : "Create New Subject"}
              </h3>
              <button className="academic-modal-close" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="academic-modal-body">
              <div className="academic-form-group">
                <label className="academic-form-label academic-form-label-required">Subject Name</label>
                <input
                  type="text"
                  required
                  className="academic-form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Mathematics, Physics, English Literature"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div className="academic-form-group">
                  <label className="academic-form-label academic-form-label-required">Subject Code</label>
                  <input
                    type="text"
                    required
                    className="academic-form-input"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., MATH101, PHYS201"
                    style={{ fontFamily: "monospace" }}
                  />
                </div>

                <div className="academic-form-group">
                  <label className="academic-form-label academic-form-label-required">Credits</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="10"
                    className="academic-form-input"
                    value={formData.credits}
                    onChange={(e) => setFormData({ ...formData, credits: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              <div className="academic-form-group">
                <label className="academic-form-label">Description</label>
                <textarea
                  className="academic-form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of the subject (optional)"
                  rows={3}
                />
              </div>

              <div className="academic-form-group">
                <label className="academic-form-label academic-form-label-required">Assigned Teacher</label>
                <select
                  required
                  className="academic-form-select"
                  value={formData.teacherId}
                  onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                >
                  <option value="">Select teacher...</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.user.firstName} {teacher.user.lastName} - {teacher.department}
                    </option>
                  ))}
                </select>
                {teachers.length === 0 && (
                  <p className="academic-form-error">
                    <AlertCircle size={12} />
                    No teachers available. Create teacher accounts first.
                  </p>
                )}
              </div>

              <div className="academic-form-actions">
                <button type="button" className="btn btn-outline" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || teachers.length === 0}
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={14} /> Saving...
                    </>
                  ) : (
                    <>
                      <Save size={14} /> {editingSubject ? "Update" : "Create"} Subject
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
