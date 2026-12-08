import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Routes, Route, useNavigate, useLocation, Navigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Bell,
  Settings,
  School,
  Shield,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  X,
  Save,
  Download,
  Server,
  Database,
  Cpu,
  HardDrive,
  Clock3,
} from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend,
} from "recharts";
import {
  apiGet,
  apiPost,
  apiPatch,
  apiDelete,
} from "../api.js";
import RoleSidebar from "../components/RoleSidebar.jsx";
import CredentialDisplay from "../components/CredentialDisplay.jsx";
import SuperAdminDeleteConfirmation from "../components/SuperAdminDeleteConfirmation.jsx";
import { SuperAdminNotifications, SuperAdminSettings, SuperAdminIssues } from "./SuperAdminOperations.jsx";
import SuperAdminAuditLogs from "./SuperAdminAuditLogs.jsx";
import "./admin.css";
import "./superadmin-zip-theme.css";

const EMPTY_SCHOOL = { name: "", code: "", address: "" };
const EMPTY_DIRECTOR = {
  firstName: "",
  lastName: "",
  email: "",
  username: "",
  password: "",
  schoolIds: [],
};
const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
const NAV = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard, group: "PLATFORM", path: "/superadmin/dashboard" },
  { id: "schools", label: "Schools", icon: Building2, group: "INSTITUTIONS", path: "/superadmin/schools" },
  { id: "directors", label: "Directors", icon: Users, group: "INSTITUTIONS", path: "/superadmin/directors" },
  { id: "company-stats", label: "Company Stats", icon: Briefcase, group: "COMPANY", path: "/superadmin/company-stats" },
  { id: "notifications", label: "Notifications", icon: Bell, group: "PLATFORM", path: "/superadmin/notifications" },
  { id: "settings", label: "Platform settings", icon: Settings, group: "PLATFORM", path: "/superadmin/settings" },
  { id: "audit-logs", label: "Audit Logs", icon: Shield, group: "OVERSIGHT", path: "/superadmin/audit-logs" },
  { id: "statistics", label: "Platform statistics", icon: BarChart3, group: "OVERSIGHT", path: "/superadmin/statistics" },
  { id: "health", label: "System health", icon: Activity, group: "OVERSIGHT", path: "/superadmin/health" },
  { id: "issues", label: "Issue tracking", icon: AlertTriangle, group: "OVERSIGHT", path: "/superadmin/issues" },
];

// ============================================================
// COMPANY STATS PAGE COMPONENT
// ============================================================

function CompanyStatsPage({ loading: parentLoading, error: parentError, message: parentMessage, setError, setMessage, onRefresh }) {
  const [stats, setStats] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 0 });
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ role: "", department: "", status: "" });
  const [sortBy, setSortBy] = useState("joiningDate");
  const [sortOrder, setSortOrder] = useState("desc");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [savingEmployee, setSavingEmployee] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deletingEmployee, setDeletingEmployee] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const refresh = () => setRefreshKey((value) => value + 1);
    window.addEventListener("superadmin:refresh", refresh);
    return () => window.removeEventListener("superadmin:refresh", refresh);
  }, []);

  const money = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));

  const loadData = async () => {
    setLoading(true);
    setError("");
    
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        sortBy,
        sortOrder,
        ...(search && { search }),
        ...(filters.role && { role: filters.role }),
        ...(filters.department && { department: filters.department }),
        ...(filters.status && { status: filters.status }),
      });

      const [statsData, employeesData] = await Promise.all([
        apiGet("/platform/company-employees/stats"),
        apiGet(`/platform/company-employees?${params}`),
      ]);

      setStats(statsData.data || statsData);
      setEmployees(employeesData.data?.employees || employeesData.employees || []);
      setPagination(employeesData.data?.pagination || employeesData.pagination || { total: 0, page: 1, limit: 20, totalPages: 0 });
    } catch (err) {
      setError(err.message || "Unable to load company employee data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [pagination.page, search, filters, sortBy, sortOrder, refreshKey]);

  const handleAddEmployee = async (formData) => {
    setSavingEmployee(true);
    setError("");
    
    try {
      await apiPost("/platform/company-employees", formData);
      setMessage("Employee added successfully");
      setShowAddModal(false);
      loadData();
    } catch (err) {
      setError(err.message || "Unable to add employee");
    } finally {
      setSavingEmployee(false);
    }
  };

  const handleUpdateEmployee = async (id, formData) => {
    setSavingEmployee(true);
    setError("");
    
    try {
      await apiPatch(`/platform/company-employees/${id}`, formData);
      setMessage("Employee updated successfully");
      setEditingEmployee(null);
      loadData();
    } catch (err) {
      setError(err.message || "Unable to update employee");
    } finally {
      setSavingEmployee(false);
    }
  };

  const handleDeleteEmployee = async () => {
    if (!deleteConfirm) return;
    
    setDeletingEmployee(true);
    setError("");
    
    try {
      await apiDelete(`/platform/company-employees/${deleteConfirm.id}`);
      setMessage("Employee deleted successfully");
      setDeleteConfirm(null);
      loadData();
    } catch (err) {
      setError(err.message || "Unable to delete employee");
    } finally {
      setDeletingEmployee(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="superadmin-loading">
        <RefreshCw size={20} className="spin" /> Loading company employee data...
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="superadmin-empty">
        <AlertTriangle size={20} />
        <p>Unable to load company data. {parentError || error}</p>
        <button onClick={() => loadData()}>Retry</button>
      </div>
    );
  }

  const { overview, byRole, byDepartment } = stats || { overview: {}, byRole: [], byDepartment: [] };
  const safeOverview = {
    totalEmployees: 0,
    activeEmployees: 0,
    inactiveEmployees: 0,
    totalMonthlySalary: 0,
    totalAnnualSalary: 0,
    averageMonthlySalary: 0,
    ...overview
  };

  return (
    <>
      <section className="platform-page-intro">
        <div>
          <h2>Company Stats</h2>
          <p>
            Manage and monitor ERP platform employees. This data is completely separate from school employees.
          </p>
        </div>
        <button className="director-submit" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> Add Employee
        </button>
      </section>

      {/* Overview Statistics */}
      <section className="superadmin-overview superadmin-kpis">
        <article>
          <Users />
          <span>Total Employees</span>
          <strong>{safeOverview.totalEmployees}</strong>
          <small>Company staff</small>
        </article>

        <article>
          <CheckCircle2 />
          <span>Active</span>
          <strong className="text-success">{safeOverview.activeEmployees}</strong>
          <small>Currently working</small>
        </article>

        <article>
          <AlertTriangle />
          <span>Inactive</span>
          <strong className="text-warning">{safeOverview.inactiveEmployees}</strong>
          <small>Not active</small>
        </article>

        <article>
          <CircleDollarSign />
          <span>Monthly Salary</span>
          <strong>{money(safeOverview.totalMonthlySalary)}</strong>
          <small>Total expense</small>
        </article>

        <article>
          <CircleDollarSign />
          <span>Annual Salary</span>
          <strong>{money(safeOverview.totalAnnualSalary)}</strong>
          <small>Yearly expense</small>
        </article>
      </section>

      <div className="platform-overview-grid">
        {/* Employee Distribution by Role */}
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <Users size={19} /> Employee Distribution by Role
              </h2>
              <p>Headcount and salary breakdown by job role</p>
            </div>
          </div>
          
          {byRole.length > 0 ? (
            <div className="platform-stat-table">
              <div className="platform-stat-row heading">
                <span>Role</span>
                <span>Count</span>
                <span>Total Salary</span>
              </div>
              {byRole.map((r) => (
                <div className="platform-stat-row" key={r.role}>
                  <span>
                    <strong>{r.role}</strong>
                  </span>
                  <b>{r.count}</b>
                  <b>{money(r.totalSalary)}</b>
                </div>
              ))}
            </div>
          ) : (
            <div className="superadmin-empty">No employees added yet</div>
          )}
        </section>

        {/* Employee Distribution by Department */}
        <section className="superadmin-panel">
          <div className="superadmin-section-title">
            <div>
              <h2>
                <Building2 size={19} /> Distribution by Department
              </h2>
              <p>Headcount and salary breakdown by department</p>
            </div>
          </div>
          
          {byDepartment.length > 0 ? (
            <div className="platform-stat-table">
              <div className="platform-stat-row heading">
                <span>Department</span>
                <span>Count</span>
                <span>Total Salary</span>
              </div>
              {byDepartment.map((d) => (
                <div className="platform-stat-row" key={d.department}>
                  <span>
                    <strong>{d.department}</strong>
                  </span>
                  <b>{d.count}</b>
                  <b>{money(d.totalSalary)}</b>
                </div>
              ))}
            </div>
          ) : (
            <div className="superadmin-empty">No employees added yet</div>
          )}
        </section>
      </div>

      {/* Salary Statistics Panel */}
      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2>
              <CircleDollarSign size={19} /> Salary Statistics
            </h2>
            <p>Comprehensive salary expense analysis</p>
          </div>
        </div>

        <div className="network-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
          <article className="network-card" style={{ padding: "20px" }}>
            <div style={{ marginBottom: "8px", fontSize: "14px", color: "#666" }}>Total Monthly</div>
            <div style={{ fontSize: "24px", fontWeight: "600", color: "#16a34a" }}>{money(safeOverview.totalMonthlySalary)}</div>
          </article>
          
          <article className="network-card" style={{ padding: "20px" }}>
            <div style={{ marginBottom: "8px", fontSize: "14px", color: "#666" }}>Total Annual</div>
            <div style={{ fontSize: "24px", fontWeight: "600", color: "#16a34a" }}>{money(safeOverview.totalAnnualSalary)}</div>
          </article>
          
          <article className="network-card" style={{ padding: "20px" }}>
            <div style={{ marginBottom: "8px", fontSize: "14px", color: "#666" }}>Average Monthly</div>
            <div style={{ fontSize: "24px", fontWeight: "600", color: "#2563eb" }}>{money(safeOverview.averageMonthlySalary)}</div>
          </article>
        </div>
      </section>

      {/* Employee Directory */}
      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2>
              <Briefcase size={19} /> Employee Directory
            </h2>
            <p>Search, filter, and manage company employees</p>
          </div>
          <span className="superadmin-count">{pagination.total} employees</span>
        </div>

        {/* Search and Filters */}
        <div className="director-search-controls" style={{ marginBottom: "20px" }}>
          <div className="superadmin-header-search" style={{ maxWidth: "400px" }}>
            <Search size={16} />
            <input
              type="search"
              placeholder="Search by name, email, or employee ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPagination(p => ({ ...p, page: 1 }));
              }}
            />
          </div>

          <select
            value={filters.role}
            onChange={(e) => {
              setFilters({ ...filters, role: e.target.value });
              setPagination(p => ({ ...p, page: 1 }));
            }}
            style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #e5e7eb" }}
          >
            <option value="">All Roles</option>
            {byRole.map((r) => (
              <option key={r.role} value={r.role}>{r.role}</option>
            ))}
          </select>

          <select
            value={filters.department}
            onChange={(e) => {
              setFilters({ ...filters, department: e.target.value });
              setPagination(p => ({ ...p, page: 1 }));
            }}
            style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #e5e7eb" }}
          >
            <option value="">All Departments</option>
            {byDepartment.map((d) => (
              <option key={d.department} value={d.department}>{d.department}</option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => {
              setFilters({ ...filters, status: e.target.value });
              setPagination(p => ({ ...p, page: 1 }));
            }}
            style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #e5e7eb" }}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split('-');
              setSortBy(field);
              setSortOrder(order);
            }}
            style={{ padding: "8px 12px", borderRadius: "6px", border: "1px solid #e5e7eb" }}
          >
            <option value="joiningDate-desc">Newest First</option>
            <option value="joiningDate-asc">Oldest First</option>
            <option value="monthlySalary-desc">Highest Salary</option>
            <option value="monthlySalary-asc">Lowest Salary</option>
            <option value="fullName-asc">Name A-Z</option>
            <option value="fullName-desc">Name Z-A</option>
          </select>
        </div>

        {loading ? (
          <div className="superadmin-loading">Loading employees...</div>
        ) : employees.length > 0 ? (
          <>
            <div className="platform-stat-table">
              <div className="platform-stat-row heading">
                <span>Employee ID</span>
                <span>Name</span>
                <span>Email</span>
                <span>Role</span>
                <span>Department</span>
                <span>Employment Type</span>
                <span>Monthly Salary</span>
                <span>Status</span>
                <span>Actions</span>
              </div>

              {employees.map((emp) => (
                <div className="platform-stat-row" key={emp.id}>
                  <span>
                    <strong>{emp.employeeId}</strong>
                  </span>
                  <span>
                    <strong>{emp.fullName}</strong>
                    <small>{emp.phone || "No phone"}</small>
                  </span>
                  <span><small>{emp.email}</small></span>
                  <b>{emp.role}</b>
                  <b>{emp.department}</b>
                  <span><small>{emp.employmentType.replace(/_/g, " ")}</small></span>
                  <b className="text-success">{money(emp.monthlySalary)}</b>
                  <span>
                    <span className={emp.isActive ? "status-resolved" : "status-rejected"}>
                      {emp.isActive ? "Active" : "Inactive"}
                    </span>
                  </span>
                  <span style={{ display: "flex", gap: "8px" }}>
                    <button
                      className="superadmin-icon-button"
                      title="Edit"
                      onClick={() => setEditingEmployee(emp)}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      className="superadmin-icon-button danger"
                      title="Delete"
                      onClick={() => setDeleteConfirm(emp)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </span>
                </div>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="principal-pagination" style={{ marginTop: "20px" }}>
                <button
                  disabled={pagination.page === 1}
                  onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                >
                  Previous
                </button>
                <span>Page {pagination.page} of {pagination.totalPages}</span>
                <button
                  disabled={pagination.page === pagination.totalPages}
                  onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="superadmin-empty">
            {search || filters.role || filters.department || filters.status
              ? "No employees match your filters"
              : "No employees added yet. Add your first employee above."}
          </div>
        )}
      </section>

      {/* Add Employee Modal */}
      {showAddModal && (
        <EmployeeFormModal
          title="Add Company Employee"
          onClose={() => setShowAddModal(false)}
          onSave={handleAddEmployee}
          saving={savingEmployee}
        />
      )}

      {/* Edit Employee Modal */}
      {editingEmployee && (
        <EmployeeFormModal
          title="Edit Employee"
          employee={editingEmployee}
          onClose={() => setEditingEmployee(null)}
          onSave={(data) => handleUpdateEmployee(editingEmployee.id, data)}
          saving={savingEmployee}
        />
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <SuperAdminDeleteConfirmation
          type="employee"
          item={{ name: deleteConfirm.fullName, id: deleteConfirm.employeeId }}
          onConfirm={handleDeleteEmployee}
          onCancel={() => setDeleteConfirm(null)}
          isDeleting={deletingEmployee}
        />
      )}
    </>
  );
}

// ============================================================
// PLATFORM ANALYTICS PAGE
// ============================================================
function PlatformAnalyticsPage() {
  const today = new Date();
  const defaultTo = today.toISOString().slice(0, 10);
  const defaultFromDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1));
  const defaultFrom = defaultFromDate.toISOString().slice(0, 10);
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiGet(`/platform/superadmin/analytics?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      setData(result?.data || result);
    } catch (err) {
      setError(err.message || "Unable to load platform analytics.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);

  const roleData = useMemo(() => Object.entries(data?.roles || {})
    .filter(([, count]) => Number(count) > 0)
    .map(([role, count]) => ({ role: role.replaceAll("_", " "), users: Number(count) })), [data]);

  const exportCsv = () => {
    if (!data) return;
    const header = ["Month", "Schools Created", "Students Admitted", "Fees Collected (INR)", "Fees Outstanding (INR)"];
    const rows = (data.monthly || []).map((item) => [item.month, item.schoolsCreated, item.studentsAdmitted, item.feesCollected, item.feesOutstanding]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `platform-analytics-${from}-to-${to}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="platform-analytics-page">
      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div><h2><BarChart3 size={19} /> Platform analytics</h2><p>Live aggregate metrics across every school in the platform.</p></div>
          <button type="button" className="superadmin-refresh" onClick={exportCsv} disabled={!data || loading}><Download size={15} /> Export CSV</button>
        </div>
        <div className="platform-analytics-filters">
          <label>From<input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} /></label>
          <label>To<input type="date" value={to} min={from} max={defaultTo} onChange={(event) => setTo(event.target.value)} /></label>
          <button type="button" className="director-submit" onClick={loadAnalytics} disabled={loading || !from || !to}><RefreshCw size={15} /> Apply range</button>
        </div>
      </section>

      {loading ? <div className="superadmin-loading"><RefreshCw size={20} className="spin" /> Loading platform analytics...</div> : error ? (
        <div className="superadmin-empty"><AlertTriangle size={20} /><p>{error}</p><button onClick={loadAnalytics}>Retry</button></div>
      ) : data ? <>
        <section className="superadmin-overview superadmin-kpis">
          <article><Building2 /><span>Total schools</span><strong>{Number(data.totals?.schools || 0).toLocaleString("en-IN")}</strong><small>All registered institutions</small></article>
          <article><Users /><span>Total accounts</span><strong>{Number(data.totals?.users || 0).toLocaleString("en-IN")}</strong><small>All platform roles</small></article>
          <article><GraduationCap /><span>Total students</span><strong>{Number(data.totals?.students || 0).toLocaleString("en-IN")}</strong><small>All enrolled students</small></article>
          <article><CircleDollarSign /><span>Fee amount in range</span><strong>{money(data.totals?.feeAmountInRange)}</strong><small>{Number(data.totals?.feeTransactions || 0).toLocaleString("en-IN")} transactions</small></article>
        </section>
        <section className="platform-analytics-grid">
          <div className="superadmin-panel platform-chart-panel">
            <h3>School and student growth</h3><p>New records created each month in the selected range.</p>
            <div className="platform-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={data.monthly || []} margin={{ top: 12, right: 18, left: 0, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Legend /><Line type="monotone" dataKey="schoolsCreated" name="Schools" stroke="#16845b" strokeWidth={2} /><Line type="monotone" dataKey="studentsAdmitted" name="Students" stroke="#3978bd" strokeWidth={2} /></LineChart></ResponsiveContainer></div>
          </div>
          <div className="superadmin-panel platform-chart-panel">
            <h3>Fee collection trend</h3><p>Paid and outstanding fee amounts (INR).</p>
            <div className="platform-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.monthly || []} margin={{ top: 12, right: 18, left: 0, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip formatter={(value) => money(value)} /><Legend /><Bar dataKey="feesCollected" name="Collected" fill="#16845b" radius={[3, 3, 0, 0]} /><Bar dataKey="feesOutstanding" name="Outstanding" fill="#d89b35" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div>
          </div>
          <div className="superadmin-panel platform-chart-panel platform-role-chart">
            <h3>User distribution by role</h3><p>Current account counts across the platform.</p>
            <div className="platform-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={roleData} layout="vertical" margin={{ top: 8, right: 18, left: 18, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="role" width={100} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="users" name="Accounts" fill="#3978bd" radius={[0, 3, 3, 0]} /></BarChart></ResponsiveContainer></div>
          </div>
        </section>
      </> : null}
    </div>
  );
}

// ============================================================
// EMPLOYEE FORM MODAL COMPONENT
// ============================================================

function EmployeeFormModal({ title, employee, onClose, onSave, saving }) {
  const [formData, setFormData] = useState(employee || {
    employeeId: "",
    fullName: "",
    email: "",
    phone: "",
    role: "",
    department: "",
    joiningDate: new Date().toISOString().split('T')[0],
    employmentType: "FULL_TIME",
    monthlySalary: "",
    isActive: true,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="superadmin-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="superadmin-modal" onSubmit={handleSubmit} style={{ maxWidth: "600px", maxHeight: "90vh", overflowY: "auto" }}>
        <div className="superadmin-modal-heading">
          <h2>{title}</h2>
          <button type="button" className="superadmin-icon-button" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <label>
            Employee ID *
            <input
              required
              disabled={!!employee}
              value={formData.employeeId}
              onChange={(e) => setFormData({ ...formData, employeeId: e.target.value.toUpperCase() })}
              placeholder="EMP001"
            />
          </label>

          <label>
            Full Name *
            <input
              required
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              placeholder="John Doe"
            />
          </label>

          <label>
            Email *
            <input
              required
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="john@company.com"
            />
          </label>

          <label>
            Phone
            <input
              value={formData.phone || ""}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+91 1234567890"
            />
          </label>

          <label>
            Role *
            <input
              required
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              placeholder="Software Developer"
            />
          </label>

          <label>
            Department *
            <input
              required
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="Engineering"
            />
          </label>

          <label>
            Joining Date *
            <input
              required
              type="date"
              value={formData.joiningDate instanceof Date ? formData.joiningDate.toISOString().split('T')[0] : (formData.joiningDate || "").split('T')[0]}
              onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
            />
          </label>

          <label>
            Employment Type *
            <select
              required
              value={formData.employmentType}
              onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })}
            >
              <option value="FULL_TIME">Full Time</option>
              <option value="PART_TIME">Part Time</option>
              <option value="CONTRACT">Contract</option>
              <option value="INTERN">Intern</option>
            </select>
          </label>

          <label>
            Monthly Salary (₹) *
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={formData.monthlySalary}
              onChange={(e) => setFormData({ ...formData, monthlySalary: e.target.value })}
              placeholder="50000"
            />
          </label>

          <label style={{ display: "flex", alignItems: "center", gap: "8px", gridColumn: "1 / -1" }}>
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
            />
            <span>Active Employee</span>
          </label>
        </div>

        <button className="director-submit" disabled={saving} style={{ marginTop: "16px" }}>
          <Save size={16} /> {saving ? "Saving..." : employee ? "Update Employee" : "Add Employee"}
        </button>
      </form>
    </div>
  );
}

export default function SuperAdminDashboard() {
  const user = JSON.parse(
    sessionStorage.getItem("sms_authenticated_user") || "{}",
  );
  const navigate = useNavigate();
  const location = useLocation();
  const [globalSearch, setGlobalSearch] = useState("");
  const [platformName, setPlatformName] = useState("SchoolERP");
  const [allowNewSchools, setAllowNewSchools] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const [schools, setSchools] = useState([]);
  const [directors, setDirectors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [directorForm, setDirectorForm] = useState(EMPTY_DIRECTOR);
  const [schoolForm, setSchoolForm] = useState(EMPTY_SCHOOL);
  const [saving, setSaving] = useState(false);
  const [savingSchool, setSavingSchool] = useState(false);
  const [savingDirector, setSavingDirector] = useState(false);
  const [editingSchool, setEditingSchool] = useState(null);
  const [editingDirector, setEditingDirector] = useState(null);
  const [directorSchoolSearch, setDirectorSchoolSearch] = useState("");
  const [editDirectorSchoolSearch, setEditDirectorSchoolSearch] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);
  const [deletingRecord, setDeletingRecord] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [healthStatus, setHealthStatus] = useState(null);
  const [healthError, setHealthError] = useState("");
  const [checkingHealth, setCheckingHealth] = useState(false);
  
  // Independent cache for each dataset - PREVENTS CROSS-PAGE DATA POLLUTION
  const [dataCache, setDataCache] = useState({
    schools: { data: null, timestamp: null },
    directors: { data: null, timestamp: null },
    dashboardStats: { data: null, timestamp: null },
  });
  const CACHE_DURATION = 30000; // 30 seconds
  
  // Determine current page from route
  const currentPath = location.pathname;
  const page = currentPath.split('/').pop() || 'dashboard';

  useEffect(() => {
    let active = true;
    const loadShellSettings = async () => {
      try {
        const response = await apiGet("/platform/superadmin/settings");
        const rows = response.data?.settings || response.settings || [];
        const name = rows.find((item) => item.key === "platformName")?.value;
        const onboarding = rows.find((item) => item.key === "allowNewSchools")?.value;
        if (active && typeof name === "string" && name.trim()) setPlatformName(name.trim());
        if (active && typeof onboarding === "boolean") setAllowNewSchools(onboarding);
      } catch { /* Shell settings do not block access to the dashboard. */ }
    };
    loadShellSettings();
    window.addEventListener("superadmin:settings-updated", loadShellSettings);
    return () => { active = false; window.removeEventListener("superadmin:settings-updated", loadShellSettings); };
  }, []);

  useEffect(() => {
    let active = true;
    const refreshUnread = async () => {
      try {
        const response = await apiGet("/platform/superadmin/notifications?limit=1");
        const data = response.data || response;
        if (active) setUnreadNotifications(data.unreadCount || 0);
      } catch { /* Notification count is non-blocking for the dashboard shell. */ }
    };
    refreshUnread();
    window.addEventListener("superadmin:notifications-updated", refreshUnread);
    return () => { active = false; window.removeEventListener("superadmin:notifications-updated", refreshUnread); };
  }, []);
  
  // Lazy load data based on current route - FIXED CACHING LOGIC
  const loadData = useCallback(async (force = false) => {
    const currentPage = location.pathname.split('/').pop() || 'dashboard';
    
    setLoading(true);
    setError("");
    
    try {
      const now = Date.now();
      
      // Only load what's needed for current page with independent cache validation
      if (currentPage === 'dashboard' || currentPage === 'superadmin') {
        // Check if dashboard stats cache is valid
        const isCacheValid = !force && 
          dataCache.dashboardStats.data && 
          dataCache.dashboardStats.timestamp && 
          (now - dataCache.dashboardStats.timestamp) < CACHE_DURATION;
        
        if (isCacheValid) {
          setDashboardStats(dataCache.dashboardStats.data);
        } else {
          const stats = await apiGet("/platform/superadmin/dashboard/stats");
          const statsData = stats?.data || stats;
          setDashboardStats(statsData);
          setDataCache(prev => ({
            ...prev,
            dashboardStats: { data: statsData, timestamp: now }
          }));
        }
      } else if (currentPage === 'schools') {
        // Check if schools cache is valid
        const isCacheValid = !force && 
          dataCache.schools.data && 
          dataCache.schools.timestamp && 
          (now - dataCache.schools.timestamp) < CACHE_DURATION;
        
        if (isCacheValid) {
          setSchools(dataCache.schools.data);
        } else {
          const s = await apiGet("/platform/schools");
          const schoolsData = s?.data || s || [];
          setSchools(schoolsData);
          setDataCache(prev => ({
            ...prev,
            schools: { data: schoolsData, timestamp: now }
          }));
        }
      } else if (currentPage === 'directors') {
        // Check if directors cache is valid
        const isDirectorsCacheValid = !force && 
          dataCache.directors.data && 
          dataCache.directors.timestamp && 
          (now - dataCache.directors.timestamp) < CACHE_DURATION;
        
        const isSchoolsCacheValid = !force && 
          dataCache.schools.data && 
          dataCache.schools.timestamp && 
          (now - dataCache.schools.timestamp) < CACHE_DURATION;
        
        if (isDirectorsCacheValid && isSchoolsCacheValid) {
          setDirectors(dataCache.directors.data);
          setSchools(dataCache.schools.data);
        } else {
          const [d, s] = await Promise.all([
            apiGet("/platform/directors"),
            apiGet("/platform/schools"),
          ]);
          const directorsData = d?.data || d || [];
          const schoolsData = s?.data || s || [];
          setDirectors(directorsData);
          setSchools(schoolsData);
          setDataCache(prev => ({
            ...prev,
            directors: { data: directorsData, timestamp: now },
            schools: { data: schoolsData, timestamp: now }
          }));
        }
      } else if (currentPage === 'statistics') {
        // Platform analytics loads its own date-filtered aggregate endpoint.
        return;
      } else if (currentPage === 'health') {
        // Health page doesn't need data
        setLoading(false);
        return;
      }
    } catch (e) {
      setError(e.message || "Unable to load platform data.");
    } finally {
      setLoading(false);
    }
  }, [location.pathname, dataCache]);
  
  useEffect(() => {
    loadData();
  }, [location.pathname]); // Reload when pathname changes
  const totals = useMemo(
    () =>
      schools.reduce(
        (a, s) => ({
          students: a.students + Number(s.studentCount || 0),
          collected: a.collected + Number(s.revenue?.collected || 0),
          pending: a.pending + Number(s.revenue?.pending || 0),
          users: a.users + Number(s.userCount || 0),
        }),
        { students: 0, collected: 0, pending: 0, users: 0 },
      ),
    [schools],
  );
  const globalFilteredSchools = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    if (!query) return schools;
    return schools.filter((s) => `${s.name || ""} ${s.code || ""} ${s.address || ""}`.toLowerCase().includes(query));
  }, [schools, globalSearch]);
  const globalFilteredDirectors = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    if (!query) return directors;
    return directors.filter((d) => `${d.firstName || ""} ${d.lastName || ""} ${d.username || ""} ${d.email || ""}`.toLowerCase().includes(query));
  }, [directors, globalSearch]);
  const filteredDirectorSchools = useMemo(() => {
    const query = directorSchoolSearch.trim().toLowerCase();
    if (!query) {
      // Show only first 3 schools when not searching
      return schools.slice(0, 3);
    }
    // Show all matching schools when searching
    return schools.filter((s) =>
      `${s.name || ""} ${s.code || ""} ${s.address || ""}`
        .toLowerCase()
        .includes(query),
    );
  }, [schools, directorSchoolSearch]);
  const filteredEditDirectorSchools = useMemo(() => {
    const query = editDirectorSchoolSearch.trim().toLowerCase();
    if (!query) {
      // Show only first 3 schools when not searching
      return schools.slice(0, 3);
    }
    // Show all matching schools when searching
    return schools.filter((s) =>
      `${s.name || ""} ${s.code || ""} ${s.address || ""}`
        .toLowerCase()
        .includes(query),
    );
  }, [schools, editDirectorSchoolSearch]);
  const createSchool = async (e) => {
    e.preventDefault();
    setSavingSchool(true);
    setError("");
    try {
      await apiPost("/platform/schools", {
        name: schoolForm.name.trim(),
        code: schoolForm.code.trim().toUpperCase(),
        address: schoolForm.address.trim(),
      });
      setSchoolForm(EMPTY_SCHOOL);
      setMessage(
        "School created successfully. You can now assign it to a Director.",
      );
      await loadData(true); // Force refresh, bypass cache
    } catch (err) {
      setError(err.message || "Unable to create school.");
    } finally {
      setSavingSchool(false);
    }
  };
  const createDirector = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        firstName: directorForm.firstName,
        lastName: directorForm.lastName,
        email: directorForm.email,
        username: directorForm.username,
        temporaryPassword: directorForm.password,
        schoolIds: directorForm.schoolIds,
      };
      
      const response = await apiPost("/platform/directors", payload);
      
      // Show credentials modal if credentials were returned
      if (response?.credentials) {
        // Get school names for selected school IDs
        const selectedSchools = schools
          .filter(s => directorForm.schoolIds.includes(s.id))
          .map(s => s.name);
        
        setCreatedCredentials({
          username: response.credentials.username,
          password: response.credentials.password,
          role: "Director",
          name: `${directorForm.firstName} ${directorForm.lastName}`,
          email: directorForm.email,
          schools: selectedSchools,
        });
      }
      
      setDirectorForm(EMPTY_DIRECTOR);
      setDirectorSchoolSearch("");
      setMessage("Director account created successfully.");
      await loadData(true); // Force refresh, bypass cache
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };
  const saveSchool = async (e) => {
    e.preventDefault();
    setSavingSchool(true);
    setError("");
    try {
      await apiPatch(`/platform/schools/${editingSchool.id}`, {
        name: editingSchool.name,
        code: editingSchool.code,
        address: editingSchool.address,
      });
      setEditingSchool(null);
      setMessage("School updated.");
      await loadData(true); // Force refresh, bypass cache
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSchool(false);
    }
  };
  const deleteSchool = (s) => {
    setError("");
    setMessage("");
    setDeleteConfirmation({ type: "school", item: s });
  };
  const saveDirector = async (e) => {
    e.preventDefault();
    setSavingDirector(true);
    setError("");
    try {
      await apiPatch(`/platform/directors/${editingDirector.id}`, {
        firstName: editingDirector.firstName,
        lastName: editingDirector.lastName,
        username: editingDirector.username,
        email: editingDirector.email,
        schoolIds:
          editingDirector.schoolIds ??
          editingDirector.ownedSchools?.map((x) => x.schoolId) ??
          [],
      });
      setEditingDirector(null);
      setMessage("Director updated.");
      await loadData(true); // Force refresh, bypass cache
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingDirector(false);
    }
  };
  const deleteDirector = (d) => {
    setError("");
    setMessage("");
    setDeleteConfirmation({ type: "director", item: d });
  };
  
  const checkHealth = useCallback(async () => {
    setCheckingHealth(true);
    setHealthError("");
    try {
      const response = await apiGet("/platform/superadmin/system-health");
      setHealthStatus(response?.data || response);
    } catch (err) {
      setHealthError(err.message || "Unable to retrieve system health.");
      setHealthStatus(null);
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    if (page !== "health") return undefined;
    checkHealth();
    const intervalId = window.setInterval(checkHealth, 60000);
    return () => window.clearInterval(intervalId);
  }, [page, checkHealth]);

  const confirmDelete = async () => {
    if (!deleteConfirmation || deletingRecord) return;
    const { type, item } = deleteConfirmation;
    const endpoint =
      type === "school"
        ? `/platform/schools/${item.id}`
        : `/platform/directors/${item.id}`;
    setDeletingRecord(true);
    setError("");
    setMessage("");
    try {
      await apiDelete(endpoint);
      setDeleteConfirmation(null);
      setMessage(
        type === "school"
          ? "School deleted successfully."
          : "Director deleted successfully.",
      );
      await loadData(true); // Force refresh, bypass cache
    } catch (err) {
      setError(err.message || `Unable to delete ${type}.`);
    } finally {
      setDeletingRecord(false);
    }
  };
  const schoolCards = (
    <div className="network-grid">
      {globalFilteredSchools.map((s) => (
        <article className="network-card" key={s.id}>
          <div className="network-card-top">
            <div className="network-school-mark">
              <School size={20} />
            </div>
            <div className="network-school-title">
              <strong>{s.name}</strong>
              <span>
                {s.code} · {s.address || "Address not added"}
              </span>
            </div>
            <div className="network-actions">
              <button
                className="superadmin-icon-button"
                title="Edit"
                onClick={() =>
                  setEditingSchool({
                    id: s.id,
                    name: s.name,
                    code: s.code,
                    address: s.address || "",
                  })
                }
              >
                <Pencil size={15} />
              </button>
              <button
                className="superadmin-icon-button danger"
                title="Delete"
                onClick={() => deleteSchool(s)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
          <div className="network-metrics">
            <div>
              <span>Students</span>
              <strong>
                {Number(s.studentCount || 0).toLocaleString("en-IN")}
              </strong>
            </div>
            <div>
              <span>Fees collected</span>
              <strong>{money(s.revenue?.collected)}</strong>
            </div>
            <div>
              <span>Pending fees</span>
              <strong>{money(s.revenue?.pending)}</strong>
            </div>
          </div>
          <div className="network-director">
            <span>DIRECTOR</span>
            <strong>
              {s.directors?.length
                ? s.directors
                    .map((d) => `${d.firstName} ${d.lastName}`)
                    .join(", ")
                : "Not assigned"}
            </strong>
          </div>
          <div className="network-card-foot">
            <span>
              Added {new Date(s.createdAt).toLocaleDateString("en-IN")}
            </span>
            <span>{s.userCount || 0} user accounts</span>
          </div>
        </article>
      ))}
    </div>
  );
  const directorCards = (
    <div className="superadmin-director-list director-management-list">
      {globalFilteredDirectors.map((d) => (
        <article key={d.id}>
          {editingDirector?.id === d.id ? (
            <form className="director-edit-form" onSubmit={saveDirector}>
              <input
                aria-label="First name"
                required
                value={editingDirector.firstName}
                onChange={(e) =>
                  setEditingDirector({
                    ...editingDirector,
                    firstName: e.target.value,
                  })
                }
              />
              <input
                aria-label="Last name"
                required
                value={editingDirector.lastName}
                onChange={(e) =>
                  setEditingDirector({
                    ...editingDirector,
                    lastName: e.target.value,
                  })
                }
              />
              <input
                aria-label="Username"
                required
                value={editingDirector.username}
                onChange={(e) =>
                  setEditingDirector({
                    ...editingDirector,
                    username: e.target.value,
                  })
                }
              />
              <input
                aria-label="Email"
                required
                type="email"
                value={editingDirector.email}
                onChange={(e) =>
                  setEditingDirector({
                    ...editingDirector,
                    email: e.target.value,
                  })
                }
              />
              <div
                className="director-edit-assignments"
                aria-label="Assigned schools"
              >
                <input
                  className="school-assignment-search"
                  type="search"
                  placeholder="Search schools by name or code…"
                  aria-label="Search schools to assign"
                  value={editDirectorSchoolSearch}
                  onChange={(e) => setEditDirectorSchoolSearch(e.target.value)}
                />
                <div className="school-assignment-results">
                  {filteredEditDirectorSchools.map((s) => (
                    <label key={s.id}>
                      <input
                        type="checkbox"
                        checked={(
                          editingDirector.schoolIds ??
                          editingDirector.ownedSchools?.map(
                            (x) => x.schoolId,
                          ) ??
                          []
                        ).includes(s.id)}
                        onChange={(e) =>
                          setEditingDirector((current) => {
                            const ids =
                              current.schoolIds ??
                              current.ownedSchools?.map((x) => x.schoolId) ??
                              [];
                            return {
                              ...current,
                              schoolIds: e.target.checked
                                ? [...ids, s.id]
                                : ids.filter((id) => id !== s.id),
                            };
                          })
                        }
                      />
                      <span>
                        {s.name}
                        <small>{s.code}</small>
                      </span>
                    </label>
                  ))}
                  {filteredEditDirectorSchools.length === 0 && (
                    <small className="school-assignment-empty">
                      No schools match your search.
                    </small>
                  )}
                  {!editDirectorSchoolSearch && schools.length > 3 && (
                    <small className="school-assignment-hint">
                      Showing {Math.min(3, schools.length)} of {schools.length} schools. Use search to find more.
                    </small>
                  )}
                </div>
              </div>
              <button className="superadmin-icon-button" disabled={savingDirector}>
                <Save size={15} />
              </button>
              <button
                type="button"
                className="superadmin-icon-button"
                onClick={() => setEditingDirector(null)}
              >
                <X size={15} />
              </button>
            </form>
          ) : (
            <>
              <div className="director-avatar">
                {d.firstName?.[0]}
                {d.lastName?.[0]}
              </div>
              <div className="superadmin-director-info">
                <strong>
                  {d.firstName} {d.lastName}
                </strong>
                <span>
                  @{d.username} · {d.email}
                </span>
                <small>
                  {d.ownedSchools?.length || 0} assigned schools:{" "}
                  {d.ownedSchools?.map((x) => x.school.name).join(", ") ||
                    "No school assigned"}
                </small>
              </div>
              <div className="superadmin-school-actions">
                <button
                  className="superadmin-icon-button"
                  title="Edit"
                  onClick={() => {
                    setEditDirectorSchoolSearch("");
                    setEditingDirector({
                      ...d,
                      schoolIds: d.ownedSchools?.map((x) => x.schoolId) || [],
                    });
                  }}
                >
                  <Pencil size={15} />
                </button>
                <button
                  className="superadmin-icon-button danger"
                  title="Delete"
                  onClick={() => deleteDirector(d)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </>
          )}
        </article>
      ))}
    </div>
  );
  
  const pageTitle = NAV.find((x) => x.path === currentPath)?.label || "Overview";
  
  // Prepare navigation items for RoleSidebar
  const navItems = NAV.map(item => ({
    ...item,
    badge: item.id === "schools" ? schools.length : undefined,
  }));

  return (
    <div className="platform-shell superadmin-role-shell">
      <RoleSidebar
        brandTitle={platformName}
        brandSubtitle="Super Admin Portal"
        brandIcon={ShieldCheck}
        navLabel="MAIN NAVIGATION"
        navItems={navItems}
        currentPage={currentPath.split('/').pop() || 'dashboard'}
        onNavigate={(pageId) => {
          const item = NAV.find(n => n.id === pageId);
          if (item) navigate(item.path);
        }}
        mobileNav={mobileNav}
        setMobileNav={setMobileNav}
        user={user}
        userRole="Super Administrator"
      />
      {mobileNav && (
        <button
          className="platform-nav-scrim"
          aria-label="Close menu"
          onClick={() => setMobileNav(false)}
        />
      )}
      <main className="platform-main">
        <header className="platform-topbar">
          <button
            className="platform-menu-toggle"
            onClick={() => setMobileNav(true)}
          >
            <Menu />
          </button>
          <div>
            <span>SUPER ADMIN PORTAL</span>
            <h1>{pageTitle}</h1>
          </div>
          <div className="superadmin-header-search">
            <Search size={16} />
            <input type="search" aria-label="Search schools and directors" placeholder="Search schools, directors…" value={globalSearch} onChange={(e) => setGlobalSearch(e.target.value)} />
          </div>
          <div className="platform-top-actions superadmin-header-actions">
            {/* <span className="platform-live"><i /> Live workspace</span> */}
            <button className="superadmin-header-icon" type="button" title="Notifications" aria-label="Notifications" onClick={() => navigate("/superadmin/notifications")}><Bell size={18} />{unreadNotifications > 0 && <span className="superadmin-notification-count">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>}</button>
            <button className="superadmin-header-icon" type="button" title="Settings" aria-label="Settings" onClick={() => navigate("/superadmin/settings")}><Settings size={18} /></button>
            <div className="superadmin-header-user">
              <span>{(user.firstName || "S").slice(0, 1)}{(user.lastName || "").slice(0, 1)}</span>
              <div><strong>{[user.firstName, user.lastName].filter(Boolean).join(" ") || "Super Admin"}</strong><small>Super Administrator</small></div>
            </div>
            <button className="superadmin-refresh" onClick={() => { if (["notifications", "settings", "issues", "company-stats"].includes(page)) window.dispatchEvent(new Event("superadmin:refresh")); else if (page === "health") checkHealth(); else loadData(true); }} title="Refresh data" aria-label="Refresh data"><RefreshCw size={15} /></button>
          </div>
        </header>
        {(error || message) && (
          <div
            className={error ? "superadmin-error" : "superadmin-success"}
            role="status"
          >
            {error || message}
            <button
              onClick={() => {
                setError("");
                setMessage("");
              }}
            >
              <X size={15} />
            </button>
          </div>
        )}
        
        <Routes>
          {/* Overview/Dashboard Route */}
          <Route path="dashboard" element={
            <>
              <section className="platform-page-intro">
                <div>
                  <h2>Welcome back, {user.firstName || "Super Admin"}</h2>
                  <p>
                    Your platform at a glance. Use the navigation to manage
                    schools, Directors, and platform performance.
                  </p>
                </div>
              </section>
              
              {loading && !dashboardStats ? (
                <>
                  {/* Skeleton KPI Cards */}
                  <section className="superadmin-overview superadmin-kpis">
                    <article className="skeleton-loading">
                      <Building2 />
                      <span>Schools</span>
                      <strong className="skeleton-text">--</strong>
                      <small>Registered institutions</small>
                    </article>
                    <article className="skeleton-loading">
                      <UserRound />
                      <span>Directors</span>
                      <strong className="skeleton-text">--</strong>
                      <small>Platform accounts</small>
                    </article>
                    <article className="skeleton-loading">
                      <GraduationCap />
                      <span>Total students</span>
                      <strong className="skeleton-text">--</strong>
                      <small>Across all schools</small>
                    </article>
                    <article className="skeleton-loading">
                      <CircleDollarSign />
                      <span>Fees collected</span>
                      <strong className="skeleton-text">₹--</strong>
                      <small>Recorded as paid</small>
                    </article>
                  </section>
                  
                  {/* Skeleton Panels */}
                  <div className="platform-overview-grid">
                    <section className="superadmin-panel skeleton-loading">
                      <div className="superadmin-section-title">
                        <div>
                          <h2>
                            <Building2 size={19} /> Top Schools
                          </h2>
                          <p>Schools with highest enrollment</p>
                        </div>
                      </div>
                      <div className="skeleton-row">
                        <div className="skeleton-icon"></div>
                        <div className="skeleton-content">
                          <div className="skeleton-line skeleton-line-title"></div>
                          <div className="skeleton-line skeleton-line-subtitle"></div>
                        </div>
                      </div>
                      <div className="skeleton-row">
                        <div className="skeleton-icon"></div>
                        <div className="skeleton-content">
                          <div className="skeleton-line skeleton-line-title"></div>
                          <div className="skeleton-line skeleton-line-subtitle"></div>
                        </div>
                      </div>
                      <div className="skeleton-row">
                        <div className="skeleton-icon"></div>
                        <div className="skeleton-content">
                          <div className="skeleton-line skeleton-line-title"></div>
                          <div className="skeleton-line skeleton-line-subtitle"></div>
                        </div>
                      </div>
                    </section>
                    
                    <section className="superadmin-panel skeleton-loading">
                      <div className="superadmin-section-title">
                        <div>
                          <h2>
                            <Users size={19} /> Recent Schools
                          </h2>
                          <p>Recently created schools</p>
                        </div>
                      </div>
                      <div className="skeleton-row">
                        <div className="skeleton-icon"></div>
                        <div className="skeleton-content">
                          <div className="skeleton-line skeleton-line-title"></div>
                          <div className="skeleton-line skeleton-line-subtitle"></div>
                        </div>
                      </div>
                      <div className="skeleton-row">
                        <div className="skeleton-icon"></div>
                        <div className="skeleton-content">
                          <div className="skeleton-line skeleton-line-title"></div>
                          <div className="skeleton-line skeleton-line-subtitle"></div>
                        </div>
                      </div>
                      <div className="skeleton-row">
                        <div className="skeleton-icon"></div>
                        <div className="skeleton-content">
                          <div className="skeleton-line skeleton-line-title"></div>
                          <div className="skeleton-line skeleton-line-subtitle"></div>
                        </div>
                      </div>
                    </section>
                  </div>
                </>
              ) : dashboardStats ? (
                    <>
                      <section className="superadmin-overview superadmin-kpis">
                        <article>
                          <Building2 />
                          <span>Schools</span>
                          <strong>{dashboardStats.overview?.totalSchools || 0}</strong>
                          <small>Registered institutions</small>
                        </article>
                        <article>
                          <UserRound />
                          <span>Directors</span>
                          <strong>{dashboardStats.overview?.totalDirectors || 0}</strong>
                          <small>Platform accounts</small>
                        </article>
                        <article>
                          <GraduationCap />
                          <span>Total students</span>
                          <strong>{(dashboardStats.overview?.totalStudents || 0).toLocaleString("en-IN")}</strong>
                          <small>Across all schools</small>
                        </article>
                        <article>
                          <CircleDollarSign />
                          <span>Fees collected</span>
                          <strong>{money(dashboardStats.revenue?.collected || 0)}</strong>
                          <small>Recorded as paid</small>
                        </article>
                      </section>
                      <div className="platform-overview-grid">
                        <section className="superadmin-panel">
                          <div className="superadmin-section-title">
                            <div>
                              <h2>
                                <Building2 size={19} /> Top Schools
                              </h2>
                              <p>Schools with highest enrollment</p>
                            </div>
                            <button onClick={() => navigate("/superadmin/schools")}>View all</button>
                          </div>
                          {dashboardStats.topSchools && dashboardStats.topSchools.length > 0 ? (
                            dashboardStats.topSchools.map((s) => (
                              <div className="platform-compact-row" key={s.id}>
                                <div className="network-school-mark">
                                  <School size={18} />
                                </div>
                                <div>
                                  <strong>{s.name}</strong>
                                  <small>{s.code}</small>
                                </div>
                                <b>{s.userCount} users</b>
                              </div>
                            ))
                          ) : (
                            <div className="superadmin-empty">No schools registered.</div>
                          )}
                        </section>
                        <section className="superadmin-panel">
                          <div className="superadmin-section-title">
                            <div>
                              <h2>
                                <Users size={19} /> Recent Schools
                              </h2>
                              <p>Recently created schools</p>
                            </div>
                            <button onClick={() => navigate("/superadmin/directors")}>Manage Directors</button>
                          </div>
                          {dashboardStats.recentSchools && dashboardStats.recentSchools.length > 0 ? (
                            dashboardStats.recentSchools.map((s) => (
                              <div className="platform-compact-row" key={s.id}>
                                <div className="network-school-mark">
                                  <School size={18} />
                                </div>
                                <div>
                                  <strong>{s.name}</strong>
                                  <small>{s.code} · {new Date(s.createdAt).toLocaleDateString()}</small>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="superadmin-empty">No schools created yet.</div>
                          )}
                        </section>
                      </div>
                    </>
                  ) : (
                    <div className="superadmin-empty">No dashboard data available. Try refreshing.</div>
                  )}
            </>
          } />
          
          {/* Schools Route */}
          <Route path="schools" element={
          <>
            <section className="superadmin-panel">
              <div className="superadmin-section-title">
                <div>
                  <h2>
                    <Plus size={19} /> Create a school
                  </h2>
                  <p>
                    Register a school on the platform. You can assign it to a
                    Director after creation.
                  </p>
                </div>
              </div>
              <form
                className="director-create-grid school-create-grid"
                onSubmit={createSchool}
              >
                <label>
                  School name
                  <input
                    required
                    maxLength={120}
                    value={schoolForm.name}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, name: e.target.value })
                    }
                    placeholder="e.g. Greenwood International School"
                  />
                </label>
                <label>
                  School code
                  <input
                    required
                    minLength={3}
                    maxLength={24}
                    pattern="[A-Za-z0-9_-]+"
                    value={schoolForm.code}
                    onChange={(e) =>
                      setSchoolForm({
                        ...schoolForm,
                        code: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="e.g. GREENWOOD"
                  />
                </label>
                <label className="school-address-field">
                  Address <span className="optional-label">(optional)</span>
                  <input
                    value={schoolForm.address}
                    onChange={(e) =>
                      setSchoolForm({ ...schoolForm, address: e.target.value })
                    }
                    placeholder="City, state, country"
                  />
                </label>
                <button className="director-submit create-school-btn" disabled={savingSchool || !allowNewSchools} title={!allowNewSchools ? "New school creation is disabled in Platform Settings" : undefined}>
                  <Plus size={18} />
                  <span>{!allowNewSchools ? "School creation disabled" : savingSchool ? "Creating School..." : "Create School"}</span>
                </button>
              </form>
            </section>
            <section className="superadmin-panel">
              <div className="superadmin-section-title">
                <div>
                  <h2>
                    <Building2 size={19} /> School management
                  </h2>
                  <p>
                    Review school-level summaries, update school information, or
                    remove eligible empty schools.
                  </p>
                </div>
                <span className="superadmin-count">
                  {schools.length} schools
                </span>
              </div>
              {loading ? (
                <div className="superadmin-loading">
                  <RefreshCw size={20} className="spin" /> Loading schools...
                </div>
              ) : error ? (
                <div className="superadmin-empty">
                  <AlertTriangle size={20} />
                  <p>Failed to load schools. {error}</p>
                  <button onClick={() => loadData(true)}>Retry</button>
                </div>
              ) : schools.length ? (
                schoolCards
              ) : (
                <div className="superadmin-empty">
                  No schools registered yet. Create your first school above.
                </div>
              )}
            </section>
          </>
          } />
          
          {/* Directors Route */}
          <Route path="directors" element={
          <>
            <section className="superadmin-panel">
              <div className="superadmin-section-title">
                <div>
                  <h2>
                    <Plus size={19} /> Create a Director
                  </h2>
                  <p>
                    Create platform-level access for a person responsible for
                    one or more schools.
                  </p>
                </div>
              </div>
              <form className="director-create-grid" onSubmit={createDirector}>
                <label>
                  First name
                  <input
                    required
                    value={directorForm.firstName}
                    onChange={(e) =>
                      setDirectorForm({
                        ...directorForm,
                        firstName: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Last name
                  <input
                    required
                    value={directorForm.lastName}
                    onChange={(e) =>
                      setDirectorForm({
                        ...directorForm,
                        lastName: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Email
                  <input
                    required
                    type="email"
                    value={directorForm.email}
                    onChange={(e) =>
                      setDirectorForm({
                        ...directorForm,
                        email: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Username
                  <input
                    required
                    minLength={3}
                    maxLength={30}
                    autoComplete="off"
                    value={directorForm.username}
                    onChange={(e) =>
                      setDirectorForm({
                        ...directorForm,
                        username: e.target.value,
                      })
                    }
                    placeholder="Username for login"
                  />
                </label>
                <label className="director-password-field">
                  Temporary password
                  <input
                    required
                    type="password"
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    value={directorForm.password}
                    onChange={(e) =>
                      setDirectorForm({
                        ...directorForm,
                        password: e.target.value,
                      })
                    }
                    placeholder="Temporary password"
                  />
                  <small>
                    8–72 characters. User should change after first login.
                  </small>
                </label>
                <fieldset className="director-school-assignment">
                  <legend>Assign schools</legend>
                  <p>
                    Select at least one school this Director will manage. You
                    can change assignments later.
                  </p>
                  {schools.length ? (
                    <>
                      <input
                        className="school-assignment-search"
                        type="search"
                        placeholder="Search by school name or code…"
                        aria-label="Search schools to assign"
                        value={directorSchoolSearch}
                        onChange={(e) =>
                          setDirectorSchoolSearch(e.target.value)
                        }
                      />
                      <div className="director-school-options">
                        {filteredDirectorSchools.map((s) => (
                          <label key={s.id}>
                            <input
                              type="checkbox"
                              checked={directorForm.schoolIds.includes(s.id)}
                              onChange={(e) =>
                                setDirectorForm((current) => ({
                                  ...current,
                                  schoolIds: e.target.checked
                                    ? [...current.schoolIds, s.id]
                                    : current.schoolIds.filter(
                                        (id) => id !== s.id,
                                      ),
                                }))
                              }
                            />
                            <span>
                              <strong>{s.name}</strong>
                              <small>{s.code}</small>
                            </span>
                          </label>
                        ))}
                        {filteredDirectorSchools.length === 0 && (
                          <small className="school-assignment-empty">
                            No schools match your search.
                          </small>
                        )}
                        {!directorSchoolSearch && schools.length > 3 && (
                          <small className="school-assignment-hint">
                            Showing {Math.min(3, schools.length)} of {schools.length} schools. Use search to find more.
                          </small>
                        )}
                      </div>
                      <small className="school-assignment-selected">
                        {directorForm.schoolIds.length} school
                        {directorForm.schoolIds.length === 1 ? "" : "s"}{" "}
                        selected
                      </small>
                    </>
                  ) : (
                    <small className="director-no-schools">
                      No schools exist yet. Create a school before assigning it
                      to a Director.
                    </small>
                  )}
                </fieldset>
                <button
                  className="director-submit"
                  disabled={saving || directorForm.schoolIds.length === 0}
                >
                  <Plus size={16} />
                  {saving ? "Creating…" : "Create Director"}
                </button>
              </form>
            </section>
            <section className="superadmin-panel">
              <div className="superadmin-section-title">
                <div>
                  <h2>
                    <Users size={19} /> Director accounts
                  </h2>
                  <p>
                    Edit account details or remove Director access. School
                    records remain intact.
                  </p>
                </div>
                <span className="superadmin-count">
                  {directors.length} Directors
                </span>
              </div>
              {loading ? (
                <div className="superadmin-loading">
                  <RefreshCw size={20} className="spin" /> Loading directors...
                </div>
              ) : error ? (
                <div className="superadmin-empty">
                  <AlertTriangle size={20} />
                  <p>Failed to load directors. {error}</p>
                  <button onClick={() => loadData(true)}>Retry</button>
                </div>
              ) : directors.length ? (
                directorCards
              ) : (
                <div className="superadmin-empty">
                  No directors created yet. Create your first director above.
                </div>
              )}
            </section>
          </>
          } />
          
          {/* Advanced platform analytics */}
          <Route path="statistics" element={<PlatformAnalyticsPage />} />

          <Route path="notifications" element={<SuperAdminNotifications />} />
          <Route path="settings" element={<SuperAdminSettings />} />
          <Route path="issues" element={<SuperAdminIssues />} />
          <Route path="audit-logs" element={<SuperAdminAuditLogs />} />

          {/* Health Route */}
          <Route path="health" element={
            <section className="superadmin-panel platform-health-panel">
              <div className="superadmin-section-title">
                <div><h2><Activity size={19} /> Platform health & system monitoring</h2><p>Authenticated live API, database, process and host metrics. Auto-refreshes every 60 seconds.</p></div>
                <button type="button" onClick={checkHealth} className="superadmin-refresh" disabled={checkingHealth}><RefreshCw size={15} className={checkingHealth ? "spin" : ""} /> {checkingHealth ? "Checking" : "Refresh"}</button>
              </div>
              {healthError ? <div className="health-notice"><AlertTriangle size={20} /><div><strong>Health check failed</strong><p>{healthError}</p></div></div> : null}
              {!healthStatus && checkingHealth ? <div className="superadmin-loading"><RefreshCw size={20} className="spin" /> Collecting system metrics...</div> : null}
              {healthStatus ? <>
                <div className="health-overall-status"><span className={healthStatus.overallStatus === "healthy" ? "health-ok" : "health-error"}>{healthStatus.overallStatus === "healthy" ? "All monitored services healthy" : "System degraded"}</span><small>Last checked: {new Date(healthStatus.checkedAt).toLocaleString()}</small></div>
                <div className="platform-health-metrics">
                  <article><Server /><span>API process</span><strong className="health-ok">{healthStatus.api?.status === "ok" ? "Online" : "Unavailable"}</strong><small>Uptime: {Math.floor((healthStatus.api?.uptimeSeconds || 0) / 3600)}h {Math.floor(((healthStatus.api?.uptimeSeconds || 0) % 3600) / 60)}m · API response: {healthStatus.api?.responseTimeMs ?? "—"} ms</small></article>
                  <article><Database /><span>Database</span><strong className={healthStatus.database?.status === "ok" ? "health-ok" : "health-error"}>{healthStatus.database?.status === "ok" ? "Connected" : "Unavailable"}</strong><small>Query latency: {healthStatus.database?.responseTimeMs ?? "—"} ms</small></article>
                  <article><HardDrive /><span>Process memory</span><strong>{(Number(healthStatus.process?.heapUsedBytes || 0) / 1048576).toFixed(1)} MB heap</strong><small>RSS: {(Number(healthStatus.process?.memoryRssBytes || 0) / 1048576).toFixed(1)} MB</small></article>
                  <article><Cpu /><span>Host resources</span><strong>{healthStatus.host?.memoryUsedPercent ?? "—"}% memory used</strong><small>{healthStatus.host?.cpuCores ?? "—"} CPU cores · load {Array.isArray(healthStatus.host?.loadAverage) ? healthStatus.host.loadAverage.map((value) => Number(value).toFixed(2)).join(" / ") : "—"}</small></article>
                  <article><Clock3 /><span>Event loop</span><strong>{healthStatus.process?.eventLoopP95DelayMs ?? "—"} ms</strong><small>95th percentile delay · CPU time: {healthStatus.process?.cpuUserTimeMs ?? 0} ms user</small></article>
                  <article><AlertTriangle /><span>Platform errors</span><strong>{healthStatus.issues?.last24Hours ?? "—"}</strong><small>{healthStatus.issues?.open ?? "—"} open · {healthStatus.issues?.lastHour ?? "—"} in the last hour</small></article>
                </div>
                <div className="health-status-row"><span>Node environment</span><strong>{healthStatus.api?.environment || "unknown"}</strong></div>
                <div className="health-status-row"><span>Host free memory</span><strong>{(Number(healthStatus.host?.freeMemoryBytes || 0) / 1073741824).toFixed(2)} GB</strong></div>
              </> : null}
              <div className="health-notice"><div className="health-notice-icon"><Activity size={20} /></div><div><strong>Central issue tracking is enabled</strong><p>Backend server errors (HTTP 5xx) are recorded with request, module, timestamp and available school context.</p><small><button type="button" onClick={() => navigate("/superadmin/issues")}>Open issue tracker</button></small></div></div>
            </section>
          } />
          
          {/* Default redirect to dashboard */}
          <Route path="*" element={<Navigate to="/superadmin/dashboard" replace />} />
        </Routes>
      </main>
      {deleteConfirmation && (
        <SuperAdminDeleteConfirmation
          type={deleteConfirmation.type}
          item={deleteConfirmation.item}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteConfirmation(null)}
          isDeleting={deletingRecord}
        />
      )}
      {editingSchool && (
        <div
          className="superadmin-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setEditingSchool(null);
          }}
        >
          <form className="superadmin-modal" onSubmit={saveSchool}>
            <div className="superadmin-modal-heading">
              <h2>Edit school</h2>
              <button
                type="button"
                className="superadmin-icon-button"
                onClick={() => setEditingSchool(null)}
              >
                <X size={18} />
              </button>
            </div>
            <label>
              School name
              <input
                required
                value={editingSchool.name}
                onChange={(e) =>
                  setEditingSchool({ ...editingSchool, name: e.target.value })
                }
              />
            </label>
            <label>
              School code
              <input
                required
                minLength={3}
                maxLength={24}
                value={editingSchool.code}
                onChange={(e) =>
                  setEditingSchool({
                    ...editingSchool,
                    code: e.target.value.toUpperCase(),
                  })
                }
              />
            </label>
            <label>
              Address
              <textarea
                value={editingSchool.address}
                onChange={(e) =>
                  setEditingSchool({
                    ...editingSchool,
                    address: e.target.value,
                  })
                }
              />
            </label>
            <button className="director-submit" disabled={savingSchool}>
              <Save size={16} /> {savingSchool ? "Saving…" : "Save changes"}
            </button>
          </form>
        </div>
      )}
      {createdCredentials && (
        <CredentialDisplay
          username={createdCredentials.username}
          password={createdCredentials.password}
          role={createdCredentials.role}
          name={createdCredentials.name}
          email={createdCredentials.email}
          schools={createdCredentials.schools}
          onClose={() => setCreatedCredentials(null)}
        />
      )}
    </div>
  );
}
