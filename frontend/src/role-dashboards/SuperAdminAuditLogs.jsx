import React, { useEffect, useState, useCallback } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Download,
  Filter,
  Eye,
  RefreshCw,
  Search,
  Shield,
  TrendingUp,
  Users,
  X,
  Calendar,
  Clock,
  User,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { apiGet } from "../api.js";
import "./admin.css";
import "./superadmin-zip-theme.css";
import "./audit-logs.css";

const SuperAdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  
  // Pagination
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });
  
  // Filters
  const [filters, setFilters] = useState({
    action: "",
    module: "",
    status: "",
    actorRole: "",
    schoolId: "",
    dateFrom: "",
    dateTo: "",
    search: "",
  });
  
  const [availableFilters, setAvailableFilters] = useState({
    actions: [],
    modules: [],
    roles: [],
    statuses: ["SUCCESS", "FAILURE"],
  });
  
  const [showFilters, setShowFilters] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Load filter options
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const response = await apiGet("/audit-logs/filters/options");
        if (response) {
          setAvailableFilters(response);
        }
      } catch (err) {
        console.error("Failed to load filter options:", err);
        // Set default values if loading fails
        setAvailableFilters({
          actions: [],
          modules: [],
          roles: [],
          statuses: ["SUCCESS", "FAILURE"],
        });
      }
    };
    loadFilterOptions();
  }, []);

  // Load logs
  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(filters.action && { action: filters.action }),
        ...(filters.module && { module: filters.module }),
        ...(filters.status && { status: filters.status }),
        ...(filters.actorRole && { actorRole: filters.actorRole }),
        ...(filters.schoolId && { schoolId: filters.schoolId }),
        ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
        ...(filters.dateTo && { dateTo: filters.dateTo }),
        ...(filters.search && { search: filters.search }),
      });

      const response = await apiGet(`/audit-logs?${params}`);
      
      if (response && response.logs) {
        setLogs(response.logs);
        setPagination(response.pagination);
      } else {
        console.error("Invalid response structure:", response);
        throw new Error("Invalid response format from server");
      }
    } catch (err) {
      console.error("Error loading audit logs:", err);
      setError(err.message || "Failed to load audit logs");
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, filters]);

  // Load statistics
  const loadStats = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
        ...(filters.dateTo && { dateTo: filters.dateTo }),
      });

      const response = await apiGet(`/audit-logs/stats/summary?${params}`);
      if (response) {
        setStats(response);
      }
    } catch (err) {
      console.error("Failed to load stats:", err);
      setStats(null);
    }
  }, [filters.dateFrom, filters.dateTo]);

  useEffect(() => {
    loadLogs();
    loadStats();
  }, [loadLogs, loadStats]);

  // View log details
  const viewLogDetails = async (logId) => {
    try {
      const response = await apiGet(`/audit-logs/${logId}`);
      setSelectedLog(response);
      setShowDetailsModal(true);
    } catch (err) {
      setError(err.message || "Failed to load log details");
    }
  };

  // Export to CSV
  const exportToCsv = async () => {
    setExporting(true);
    setError("");
    
    try {
      const params = new URLSearchParams({
        ...(filters.action && { action: filters.action }),
        ...(filters.module && { module: filters.module }),
        ...(filters.status && { status: filters.status }),
        ...(filters.actorRole && { actorRole: filters.actorRole }),
        ...(filters.schoolId && { schoolId: filters.schoolId }),
        ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
        ...(filters.dateTo && { dateTo: filters.dateTo }),
        ...(filters.search && { search: filters.search }),
        limit: "10000",
      });

      const token = localStorage.getItem("accessToken");
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"}/audit-logs/export/csv?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Export failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setMessage("Audit logs exported successfully");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to export audit logs");
    } finally {
      setExporting(false);
    }
  };

  // Apply filters
  const applyFilters = () => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    setShowFilters(false);
  };

  // Clear filters
  const clearFilters = () => {
    setFilters({
      action: "",
      module: "",
      status: "",
      actorRole: "",
      schoolId: "",
      dateFrom: "",
      dateTo: "",
      search: "",
    });
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Get action badge color
  const getActionBadgeColor = (action) => {
    const colors = {
      CREATE: "badge-success",
      UPDATE: "badge-info",
      DELETE: "badge-danger",
      LOGIN: "badge-primary",
      LOGIN_FAILED: "badge-warning",
      LOGOUT: "badge-secondary",
      PASSWORD_CHANGE: "badge-info",
      PASSWORD_RESET: "badge-warning",
      EXPORT: "badge-purple",
    };
    return colors[action] || "badge-secondary";
  };

  // Get status badge
  const getStatusBadge = (status) => {
    if (status === "SUCCESS") {
      return (
        <span className="badge badge-success">
          <CheckCircle2 size={12} /> Success
        </span>
      );
    }
    return (
      <span className="badge badge-danger">
        <AlertCircle size={12} /> Failure
      </span>
    );
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="superadmin-content">
      {/* Header */}
      <div className="content-header">
        <div>
          <h1 className="page-title">
            <Shield size={28} />
            Audit Logs
          </h1>
          <p className="page-subtitle">
            Platform-wide security and activity audit trail
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-secondary"
            onClick={() => {
              loadLogs();
              loadStats();
            }}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={16} />
            Filters {Object.values(filters).filter(Boolean).length > 0 && `(${Object.values(filters).filter(Boolean).length})`}
          </button>
          <button
            className="btn btn-primary"
            onClick={exportToCsv}
            disabled={exporting || loading}
          >
            <Download size={16} />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          {error}
          <button onClick={() => setError("")} className="alert-close">
            <X size={16} />
          </button>
        </div>
      )}

      {message && (
        <div className="alert alert-success">
          <CheckCircle2 size={16} />
          {message}
          <button onClick={() => setMessage("")} className="alert-close">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Stats Cards */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon stat-icon-primary">
              <Activity size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Total Logs</div>
              <div className="stat-value">{stats.summary.total.toLocaleString()}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-success">
              <CheckCircle2 size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Successful</div>
              <div className="stat-value">{stats.summary.success.toLocaleString()}</div>
              <div className="stat-trend text-success">
                {stats.summary.successRate}% success rate
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-danger">
              <AlertCircle size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Failed</div>
              <div className="stat-value">{stats.summary.failed.toLocaleString()}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-info">
              <TrendingUp size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Top Action</div>
              <div className="stat-value-sm">
                {stats.byAction[0]?.action || "N/A"}
              </div>
              <div className="stat-trend">
                {stats.byAction[0]?.count || 0} occurrences
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filters-header">
            <h3>Filter Audit Logs</h3>
            <button onClick={() => setShowFilters(false)} className="btn-icon">
              <X size={20} />
            </button>
          </div>

          <div className="filters-grid">
            <div className="form-group">
              <label>Search</label>
              <input
                type="text"
                className="form-control"
                placeholder="Search description, actor, entity..."
                value={filters.search}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, search: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label>Action</label>
              <select
                className="form-control"
                value={filters.action}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, action: e.target.value }))
                }
              >
                <option value="">All Actions</option>
                {availableFilters.actions.map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Module</label>
              <select
                className="form-control"
                value={filters.module}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, module: e.target.value }))
                }
              >
                <option value="">All Modules</option>
                {availableFilters.modules.map((module) => (
                  <option key={module} value={module}>
                    {module}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Status</label>
              <select
                className="form-control"
                value={filters.status}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, status: e.target.value }))
                }
              >
                <option value="">All Statuses</option>
                {availableFilters.statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Actor Role</label>
              <select
                className="form-control"
                value={filters.actorRole}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, actorRole: e.target.value }))
                }
              >
                <option value="">All Roles</option>
                {availableFilters.roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Date From</label>
              <input
                type="date"
                className="form-control"
                value={filters.dateFrom}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label>Date To</label>
              <input
                type="date"
                className="form-control"
                value={filters.dateTo}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, dateTo: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label>School ID (Optional)</label>
              <input
                type="text"
                className="form-control"
                placeholder="Enter school ID"
                value={filters.schoolId}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, schoolId: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="filters-actions">
            <button className="btn btn-secondary" onClick={clearFilters}>
              Clear All
            </button>
            <button className="btn btn-primary" onClick={applyFilters}>
              Apply Filters
            </button>
          </div>
        </div>
      )}

      {/* Audit Logs Table */}
      {loading && logs.length === 0 ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading audit logs...</p>
        </div>
      ) : logs.length === 0 ? (
        <div className="empty-state">
          <FileText size={48} />
          <h3>No Audit Logs Found</h3>
          <p>No logs match your current filters.</p>
          {Object.values(filters).some(Boolean) && (
            <button className="btn btn-secondary" onClick={clearFilters}>
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action</th>
                  <th>Module</th>
                  <th>Actor</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="cell-timestamp">
                        <Clock size={14} />
                        {formatDate(log.createdAt)}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${getActionBadgeColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-outline">
                        {log.module || "N/A"}
                      </span>
                    </td>
                    <td>
                      <div className="cell-actor">
                        <User size={14} />
                        <div>
                          <div className="actor-name">{log.actorName || "System"}</div>
                          <div className="actor-role">{log.actorRole || "N/A"}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="cell-description" title={log.description}>
                        {log.description}
                      </div>
                    </td>
                    <td>{getStatusBadge(log.status)}</td>
                    <td>
                      <button
                        className="btn-icon"
                        onClick={() => viewLogDetails(log.id)}
                        title="View Details"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pagination-container">
            <div className="pagination-info">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to{" "}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
              {pagination.total} logs
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary"
                onClick={() =>
                  setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
                }
                disabled={pagination.page === 1 || loading}
              >
                Previous
              </button>
              <span className="pagination-pages">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                className="btn btn-secondary"
                onClick={() =>
                  setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
                }
                disabled={pagination.page >= pagination.totalPages || loading}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {/* Log Details Modal */}
      {showDetailsModal && selectedLog && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Audit Log Details</h2>
              <button
                className="btn-icon"
                onClick={() => setShowDetailsModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              <div className="log-details-grid">
                <div className="detail-section">
                  <h3>Basic Information</h3>
                  <div className="detail-row">
                    <span className="detail-label">Log ID:</span>
                    <span className="detail-value">{selectedLog.id}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Timestamp:</span>
                    <span className="detail-value">{formatDate(selectedLog.createdAt)}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Action:</span>
                    <span className={`badge ${getActionBadgeColor(selectedLog.action)}`}>
                      {selectedLog.action}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Module:</span>
                    <span className="detail-value">{selectedLog.module || "N/A"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Status:</span>
                    {getStatusBadge(selectedLog.status)}
                  </div>
                  {selectedLog.errorMessage && (
                    <div className="detail-row">
                      <span className="detail-label">Error:</span>
                      <span className="detail-value text-danger">
                        {selectedLog.errorMessage}
                      </span>
                    </div>
                  )}
                </div>

                <div className="detail-section">
                  <h3>Actor Information</h3>
                  <div className="detail-row">
                    <span className="detail-label">Name:</span>
                    <span className="detail-value">{selectedLog.actorName || "N/A"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Role:</span>
                    <span className="detail-value">{selectedLog.actorRole || "N/A"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Email:</span>
                    <span className="detail-value">{selectedLog.actorEmail || "N/A"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">User ID:</span>
                    <span className="detail-value">{selectedLog.actorUserId || "N/A"}</span>
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Request Context</h3>
                  <div className="detail-row">
                    <span className="detail-label">IP Address:</span>
                    <span className="detail-value">{selectedLog.ipAddress || "N/A"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">User Agent:</span>
                    <span className="detail-value" title={selectedLog.userAgent}>
                      {selectedLog.userAgent ? selectedLog.userAgent.substring(0, 50) + "..." : "N/A"}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Request ID:</span>
                    <span className="detail-value">{selectedLog.requestId || "N/A"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">School ID:</span>
                    <span className="detail-value">{selectedLog.schoolId || "N/A"}</span>
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Entity Information</h3>
                  <div className="detail-row">
                    <span className="detail-label">Entity Type:</span>
                    <span className="detail-value">{selectedLog.entityType || "N/A"}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Entity ID:</span>
                    <span className="detail-value">{selectedLog.entityId || "N/A"}</span>
                  </div>
                  <div className="detail-row full-width">
                    <span className="detail-label">Description:</span>
                    <span className="detail-value">{selectedLog.description}</span>
                  </div>
                </div>

                {(selectedLog.beforeState || selectedLog.afterState) && (
                  <div className="detail-section full-width">
                    <h3>State Changes</h3>
                    <div className="state-comparison">
                      {selectedLog.beforeState && (
                        <div className="state-block">
                          <h4>Before</h4>
                          <pre className="state-json">
                            {JSON.stringify(selectedLog.beforeState, null, 2)}
                          </pre>
                        </div>
                      )}
                      {selectedLog.afterState && (
                        <div className="state-block">
                          <h4>After</h4>
                          <pre className="state-json">
                            {JSON.stringify(selectedLog.afterState, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowDetailsModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminAuditLogs;
