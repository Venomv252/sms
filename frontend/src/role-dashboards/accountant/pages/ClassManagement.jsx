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
  Calendar,
  Filter,
  RefreshCw,
  CheckCircle,
} from "lucide-react";
import { apiGet, apiPost, apiPatch, apiDelete } from "../../../api.js";
import "./academic-management.css";

export default function ClassManagement({ setError, setMessage }) {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    grade: "",
    section: "",
    subjectId: "",
    teacherId: "",
    academicYear: new Date().getFullYear().toString(),
  });
  const [filters, setFilters] = useState({
    grade: "",
    section: "",
    search: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // Debug: Check user authentication
  useEffect(() => {
    const user = JSON.parse(sessionStorage.getItem('sms_authenticated_user') || '{}');
    console.log('ClassManagement - Current User:', {
      role: user.role,
      schoolId: user.schoolId,
      id: user.id
    });
    if (user.role !== 'ACCOUNTANT') {
      setError(`Access Denied: You must be logged in as an Accountant. Current role: ${user.role}`);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      
      const params = new URLSearchParams();
      if (filters.grade) params.append("grade", filters.grade);
      if (filters.section) params.append("section", filters.section);

      const [classesRes, subjectsRes, teachersRes] = await Promise.all([
        apiGet(`/classes?${params.toString()}`).catch(err => {
          console.error("Classes error:", err);
          return { data: { classes: [] } };
        }),
        apiGet("/subjects?limit=1000").catch(err => {
          console.error("Subjects error:", err);
          return { data: { subjects: [] } };
        }),
        apiGet("/teachers").catch(err => {
          console.error("Teachers error:", err);
          return { data: [] };
        }),
      ]);

      setClasses(classesRes.data?.classes || []);
      setSubjects(subjectsRes.data?.subjects || []);
      setTeachers(teachersRes.data || []);
    } catch (err) {
      console.error("Load data error:", err);
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (classData = null) => {
    if (classData) {
      setEditingClass(classData);
      setFormData({
        name: classData.name,
        grade: classData.grade,
        section: classData.section,
        subjectId: classData.subject.id,
        teacherId: classData.teacher.id,
        academicYear: classData.academicYear,
      });
    } else {
      setEditingClass(null);
      setFormData({
        name: "",
        grade: "",
        section: "",
        subjectId: "",
        teacherId: "",
        academicYear: new Date().getFullYear().toString(),
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingClass(null);
    setFormData({
      name: "",
      grade: "",
      section: "",
      subjectId: "",
      teacherId: "",
      academicYear: new Date().getFullYear().toString(),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      if (editingClass) {
        await apiPatch(`/classes/${editingClass.id}`, formData);
        setMessage("Class updated successfully");
      } else {
        await apiPost("/classes", formData);
        setMessage("Class created successfully");
      }
      handleCloseModal();
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to save class");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (classId, className) => {
    if (!window.confirm(`Are you sure you want to delete "${className}"?`)) {
      return;
    }

    try {
      await apiDelete(`/classes/${classId}`);
      setMessage("Class deleted successfully");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to delete class");
    }
  };

  const filteredClasses = classes.filter((cls) => {
    if (filters.search) {
      const search = filters.search.toLowerCase();
      return (
        cls.name.toLowerCase().includes(search) ||
        cls.teacher.name.toLowerCase().includes(search) ||
        cls.subject.name.toLowerCase().includes(search) ||
        cls.grade.toLowerCase().includes(search) ||
        cls.section.toLowerCase().includes(search)
      );
    }
    return true;
  });

  const stats = {
    total: filteredClasses.length,
    byGrade: [...new Set(filteredClasses.map((c) => c.grade))].length,
    teachers: [...new Set(filteredClasses.map((c) => c.teacher.id))].length,
    subjects: [...new Set(filteredClasses.map((c) => c.subject.id))].length,
  };

  return (
    <div className="academic-management-container">
      {/* Header */}
      <div className="academic-header">
        <div className="academic-header-content">
          <h2>Class Management</h2>
          <p>Create and manage classes, assign teachers and subjects</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={16} /> Create New Class
        </button>
      </div>

      {/* Stats Cards */}
      <div className="academic-stats-grid">
        <div className="academic-stat-card" style={{"--gradient-start": "#667eea", "--gradient-end": "#764ba2"}}>
          <div className="academic-stat-content">
            <div className="academic-stat-icon" style={{"--gradient-start": "#667eea", "--gradient-end": "#764ba2"}}>
              <BookOpen size={26} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.total}</div>
              <div className="academic-stat-label">Total Classes</div>
            </div>
          </div>
        </div>

        <div className="academic-stat-card" style={{"--gradient-start": "#f093fb", "--gradient-end": "#f5576c"}}>
          <div className="academic-stat-content">
            <div className="academic-stat-icon" style={{"--gradient-start": "#f093fb", "--gradient-end": "#f5576c"}}>
              <GraduationCap size={26} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.byGrade}</div>
              <div className="academic-stat-label">Grade Levels</div>
            </div>
          </div>
        </div>

        <div className="academic-stat-card" style={{"--gradient-start": "#4facfe", "--gradient-end": "#00f2fe"}}>
          <div className="academic-stat-content">
            <div className="academic-stat-icon" style={{"--gradient-start": "#4facfe", "--gradient-end": "#00f2fe"}}>
              <Users size={26} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.teachers}</div>
              <div className="academic-stat-label">Active Teachers</div>
            </div>
          </div>
        </div>

        <div className="academic-stat-card" style={{"--gradient-start": "#fa709a", "--gradient-end": "#fee140"}}>
          <div className="academic-stat-content">
            <div className="academic-stat-icon" style={{"--gradient-start": "#fa709a", "--gradient-end": "#fee140"}}>
              <BookOpen size={26} />
            </div>
            <div className="academic-stat-info">
              <div className="academic-stat-value">{stats.subjects}</div>
              <div className="academic-stat-label">Subjects Taught</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="academic-filters-card">
        <div className="academic-filters-header">
          <Filter size={18} style={{ color: "#64748b" }} />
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
                placeholder="Search classes, teachers, subjects..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
          </div>
          <div className="academic-filter-group">
            <label className="academic-filter-label">Grade</label>
            <select
              className="academic-select"
              value={filters.grade}
              onChange={(e) => setFilters({ ...filters, grade: e.target.value })}
            >
              <option value="">All Grades</option>
              {[...new Set(classes.map((c) => c.grade))].sort().map((grade) => (
                <option key={grade} value={grade}>
                  Grade {grade}
                </option>
              ))}
            </select>
          </div>
          <div className="academic-filter-group">
            <label className="academic-filter-label">Section</label>
            <select
              className="academic-select"
              value={filters.section}
              onChange={(e) => setFilters({ ...filters, section: e.target.value })}
            >
              <option value="">All Sections</option>
              {[...new Set(classes.map((c) => c.section))].sort().map((section) => (
                <option key={section} value={section}>
                  Section {section}
                </option>
              ))}
            </select>
          </div>
          <div className="academic-filter-group">
            <button
              className="btn btn-outline"
              onClick={() => {
                setFilters({ grade: "", section: "", search: "" });
                loadData();
              }}
              style={{ width: "100%" }}
            >
              <RefreshCw size={14} /> Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Classes Table */}
      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: "#1e293b", margin: 0 }}>
            Classes ({filteredClasses.length})
          </h3>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>
            <RefreshCw size={24} style={{ animation: "spin 1s linear infinite" }} />
            <p style={{ marginTop: 12 }}>Loading classes...</p>
          </div>
        ) : filteredClasses.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center" }}>
            <BookOpen size={48} style={{ color: "#cbd5e1", margin: "0 auto 16px" }} />
            <h3 style={{ color: "#1e293b", marginBottom: 8 }}>No Classes Found</h3>
            <p style={{ color: "#64748b", marginBottom: 20 }}>
              {filters.grade || filters.section || filters.search
                ? "Try adjusting your filters"
                : "Create your first class to get started"}
            </p>
            {!filters.grade && !filters.section && !filters.search && (
              <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                <Plus size={16} /> Create Class
              </button>
            )}
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                  <th style={{ padding: "12px 20px", textAlign: "left", fontSize: 13, fontWeight: 600, color: "#64748b" }}>
                    Class Name
                  </th>
                  <th style={{ padding: "12px 20px", textAlign: "left", fontSize: 13, fontWeight: 600, color: "#64748b" }}>
                    Grade / Section
                  </th>
                  <th style={{ padding: "12px 20px", textAlign: "left", fontSize: 13, fontWeight: 600, color: "#64748b" }}>
                    Subject
                  </th>
                  <th style={{ padding: "12px 20px", textAlign: "left", fontSize: 13, fontWeight: 600, color: "#64748b" }}>
                    Teacher
                  </th>
                  <th style={{ padding: "12px 20px", textAlign: "left", fontSize: 13, fontWeight: 600, color: "#64748b" }}>
                    Academic Year
                  </th>
                  <th style={{ padding: "12px 20px", textAlign: "center", fontSize: 13, fontWeight: 600, color: "#64748b" }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredClasses.map((cls) => (
                  <tr key={cls.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "16px 20px" }}>
                      <div style={{ fontWeight: 600, color: "#1e293b", fontSize: 14 }}>{cls.name}</div>
                      <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>ID: {cls.id.slice(0, 8)}...</div>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "4px 10px",
                          background: "#e0e7ff",
                          color: "#4338ca",
                          borderRadius: 6,
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        {cls.grade}-{cls.section}
                      </span>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <div style={{ fontSize: 14, fontWeight: 500, color: "#1e293b" }}>{cls.subject.name}</div>
                      <div style={{ fontSize: 12, color: "#94a3b8" }}>{cls.subject.code}</div>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <div style={{ fontSize: 14, fontWeight: 500, color: "#1e293b" }}>{cls.teacher.name}</div>
                      <div style={{ fontSize: 12, color: "#94a3b8" }}>{cls.teacher.department}</div>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Calendar size={14} style={{ color: "#94a3b8" }} />
                        <span style={{ fontSize: 14, color: "#64748b" }}>{cls.academicYear}</span>
                      </div>
                    </td>
                    <td style={{ padding: "16px 20px" }}>
                      <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => handleOpenModal(cls)}
                          title="Edit class"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => handleDelete(cls.id, cls.name)}
                          title="Delete class"
                          style={{ color: "#dc2626", borderColor: "#fecaca" }}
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
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 20,
          }}
          onClick={handleCloseModal}
        >
          <div
            className="card"
            style={{ maxWidth: 600, width: "100%", maxHeight: "90vh", overflow: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "20px 24px", borderBottom: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ fontSize: 18, fontWeight: 600, color: "#1e293b", margin: 0 }}>
                  {editingClass ? "Edit Class" : "Create New Class"}
                </h3>
                <button
                  onClick={handleCloseModal}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 8,
                    cursor: "pointer",
                    color: "#64748b",
                    borderRadius: 6,
                  }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: 24 }}>
              <div style={{ display: "grid", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                    Class Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Mathematics - Grade 10A"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #e2e8f0",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 }}
                    >
                      Grade *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.grade}
                      onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                      placeholder="e.g., 10"
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                        fontSize: 14,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 }}
                    >
                      Section *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.section}
                      onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                      placeholder="e.g., A"
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                        fontSize: 14,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                    Subject *
                  </label>
                  <select
                    required
                    value={formData.subjectId}
                    onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #e2e8f0",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  >
                    <option value="">Select subject...</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name} ({subject.code}) - {subject.teacher.name}
                      </option>
                    ))}
                  </select>
                  {subjects.length === 0 && (
                    <p style={{ fontSize: 12, color: "#ef4444", marginTop: 4 }}>
                      <AlertCircle size={12} style={{ display: "inline", marginRight: 4 }} />
                      No subjects available. Create subjects first.
                    </p>
                  )}
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                    Teacher *
                  </label>
                  <select
                    required
                    value={formData.teacherId}
                    onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #e2e8f0",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  >
                    <option value="">Select teacher...</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.user.firstName} {teacher.user.lastName} - {teacher.department}
                      </option>
                    ))}
                  </select>
                  {teachers.length === 0 && (
                    <p style={{ fontSize: 12, color: "#ef4444", marginTop: 4 }}>
                      <AlertCircle size={12} style={{ display: "inline", marginRight: 4 }} />
                      No teachers available. Create teacher accounts first.
                    </p>
                  )}
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                    Academic Year *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.academicYear}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                    placeholder="e.g., 2024-2025"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #e2e8f0",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
                <button type="button" className="btn btn-outline" onClick={handleCloseModal} style={{ flex: 1 }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || subjects.length === 0 || teachers.length === 0}
                  style={{ flex: 1 }}
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> Saving...
                    </>
                  ) : (
                    <>
                      <Save size={14} /> {editingClass ? "Update" : "Create"} Class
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
