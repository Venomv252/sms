import React, { useCallback, useEffect, useState } from "react";
import {
  Activity, Bell, Check, CheckCheck,
  CircleAlert, Clock3, Plus, RefreshCw, Search, Settings2, Trash2,
  X, Save, ShieldCheck,
} from "lucide-react";
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "../api.js";
import "./superadmin-operations.css";

const dateTime = (value) => value ? new Date(value).toLocaleString() : "—";
const defaultSettings = [
  { key: "platformName", value: "SchoolERP", category: "GENERAL", description: "Name displayed across the platform." },
  { key: "allowNewSchools", value: true, category: "OPERATIONS", description: "Controls whether new school tenants can be created." },
];

function PageHeader({ icon: Icon, title, description, onRefresh, refreshing = false, action }) {
  return <div className="sa-ops-header"><div className="sa-ops-heading"><span className="sa-ops-heading-icon"><Icon size={20} /></span><div><h2>{title}</h2><p>{description}</p></div></div><div className="sa-ops-header-actions">{action}{onRefresh && <button className="sa-ops-icon-btn" onClick={onRefresh} title="Refresh" disabled={refreshing}><RefreshCw size={16} className={refreshing ? "sa-spin" : ""} /></button>}</div></div>;
}
function Notice({ error, success, clear }) {
  if (!error && !success) return null;
  return <div className={`sa-ops-notice ${error ? "is-error" : "is-success"}`} role="status"><span>{error || success}</span><button onClick={clear} aria-label="Dismiss"><X size={15}/></button></div>;
}

export function SuperAdminNotifications() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showComposer, setShowComposer] = useState(false);
  const [form, setForm] = useState({ title: "", message: "", type: "INFO" });

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await apiGet("/platform/superadmin/notifications?limit=100");
      const data = response.data || response;
      setItems(data.notifications || []); setUnreadCount(data.unreadCount || 0);
      window.dispatchEvent(new Event("superadmin:notifications-updated"));
    } catch (e) { setError(e.message || "Unable to load notifications."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); const refresh = () => load(); window.addEventListener("superadmin:refresh", refresh); return () => window.removeEventListener("superadmin:refresh", refresh); }, [load]);

  const create = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await apiPost("/platform/superadmin/notifications", form);
      setForm({ title: "", message: "", type: "INFO" }); setShowComposer(false);
      setSuccess("Notification created."); await load();
    } catch (e) { setError(e.message || "Unable to create notification."); }
    finally { setSaving(false); }
  };
  const toggleRead = async (item) => {
    try { await apiPatch(`/platform/superadmin/notifications/${item.id}/read`, { isRead: !item.isRead }); await load(); }
    catch (e) { setError(e.message || "Unable to update notification."); }
  };
  const remove = async (item) => {
    if (!window.confirm(`Delete notification “${item.title}”?`)) return;
    try { await apiDelete(`/platform/superadmin/notifications/${item.id}`); setSuccess("Notification deleted."); await load(); }
    catch (e) { setError(e.message || "Unable to delete notification."); }
  };

  return <section className="sa-ops-page">
    <PageHeader icon={Bell} title="Platform notifications" description="Create and manage notices for the Super Admin workspace." onRefresh={load} refreshing={loading} action={<button className="sa-ops-primary" onClick={() => setShowComposer((v) => !v)}><Plus size={16}/> New notification</button>} />
    <Notice error={error} success={success} clear={() => { setError(""); setSuccess(""); }}/>
    <div className="sa-ops-metrics"><div><span>Total notifications</span><strong>{items.length}</strong></div><div><span>Unread</span><strong>{unreadCount}</strong></div><div><span>Read</span><strong>{Math.max(0, items.length - unreadCount)}</strong></div></div>
    {showComposer && <form className="sa-ops-card sa-ops-form" onSubmit={create}><div className="sa-ops-card-title"><h3>Create notification</h3><button type="button" className="sa-ops-icon-btn" onClick={() => setShowComposer(false)}><X size={16}/></button></div><label>Title<input maxLength={140} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}/></label><label>Message<textarea maxLength={4000} required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}/></label><label>Type<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="INFO">Information</option><option value="SUCCESS">Success</option><option value="WARNING">Warning</option><option value="ERROR">Error</option></select></label><button className="sa-ops-primary" disabled={saving}><Save size={15}/>{saving ? "Creating…" : "Publish notification"}</button></form>}
    <div className="sa-ops-list-heading"><h3>Notification history</h3><span>{unreadCount} unread</span></div>
    {loading ? <div className="sa-ops-empty"><RefreshCw className="sa-spin"/> Loading notifications…</div> : items.length === 0 ? <div className="sa-ops-empty"><Bell size={24}/><strong>No notifications yet</strong><span>Create a notification to start the platform feed.</span></div> : <div className="sa-ops-list">{items.map((item) => <article className={`sa-ops-notification ${item.isRead ? "is-read" : "is-unread"}`} key={item.id}><span className={`sa-ops-type-dot type-${item.type.toLowerCase()}`}/><div className="sa-ops-notification-body"><div className="sa-ops-notification-title"><strong>{item.title}</strong><span className={`sa-ops-pill type-${item.type.toLowerCase()}`}>{item.type}</span>{!item.isRead && <span className="sa-ops-unread-label">UNREAD</span>}</div><p>{item.message}</p><small><Clock3 size={12}/>{dateTime(item.createdAt)}</small></div><div className="sa-ops-row-actions"><button className="sa-ops-icon-btn" title={item.isRead ? "Mark unread" : "Mark read"} onClick={() => toggleRead(item)}>{item.isRead ? <Check size={16}/> : <CheckCheck size={16}/>}</button><button className="sa-ops-icon-btn danger" title="Delete" onClick={() => remove(item)}><Trash2 size={16}/></button></div></article>)}</div>}
  </section>;
}

export function SuperAdminSettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await apiGet("/platform/superadmin/settings");
      const rows = response.data?.settings || response.settings || [];
      setSettings(defaultSettings.map((item) => ({ ...item, ...(rows.find((row) => row.key === item.key) || {}) })));
    } catch (e) { setError(e.message || "Unable to load platform settings."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); const refresh = () => load(); window.addEventListener("superadmin:refresh", refresh); return () => window.removeEventListener("superadmin:refresh", refresh); }, [load]);
  const updateValue = (key, value) => setSettings((current) => current.map((item) => item.key === key ? { ...item, value } : item));
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      for (const setting of settings) await apiPut(`/platform/superadmin/settings/${encodeURIComponent(setting.key)}`, { value: setting.value });
      setSuccess("Platform settings saved successfully.");
      window.dispatchEvent(new Event("superadmin:settings-updated"));
      await load();
    } catch (e) { setError(e.message || "Unable to save platform settings."); }
    finally { setSaving(false); }
  };
  const categories = [...new Set(settings.map((item) => item.category))];
  return <section className="sa-ops-page">
    <PageHeader icon={Settings2} title="Platform settings" description="Manage persistent configuration for the SchoolERP platform." onRefresh={load} refreshing={loading} />
    <Notice error={error} success={success} clear={() => { setError(""); setSuccess(""); }}/>
    {loading ? <div className="sa-ops-empty"><RefreshCw className="sa-spin"/> Loading settings…</div> : <form onSubmit={save} className="sa-ops-settings-form">{categories.map((category) => <section className="sa-ops-card" key={category}><div className="sa-ops-card-title"><h3>{category.charAt(0) + category.slice(1).toLowerCase()} settings</h3><span>{settings.filter((x) => x.category === category).length} options</span></div><div className="sa-ops-settings-grid">{settings.filter((x) => x.category === category).map((setting) => <label className="sa-ops-setting" key={setting.key}><span>{setting.key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}</span><small>{setting.description}</small>{typeof setting.value === "boolean" ? <span className="sa-ops-toggle-row"><input type="checkbox" checked={setting.value} onChange={(e) => updateValue(setting.key, e.target.checked)}/><b>{setting.value ? "Enabled" : "Disabled"}</b></span> : <input type="text" maxLength={100} value={setting.value} onChange={(e) => updateValue(setting.key, e.target.value)}/>}</label>)}</div></section>)}<div className="sa-ops-settings-footer"><span><ShieldCheck size={15}/> Changes are stored in PostgreSQL.</span><button className="sa-ops-primary" disabled={saving}><Save size={16}/>{saving ? "Saving…" : "Save all settings"}</button></div></form>}
  </section>;
}

export function SuperAdminIssues() {
  const [issues, setIssues] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ status: "", severity: "", search: "" });
  const [selected, setSelected] = useState(null);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams({ limit: "100", ...(filters.status && { status: filters.status }), ...(filters.severity && { severity: filters.severity }), ...(filters.search && { search: filters.search }) });
      const response = await apiGet(`/platform/superadmin/issues?${params}`);
      const data = response.data || response; setIssues(data.issues || []); setCounts(data.counts || {});
      if (selected) setSelected((data.issues || []).find((x) => x.id === selected.id) || null);
    } catch (e) { setError(e.message || "Unable to load platform issues."); }
    finally { setLoading(false); }
  }, [filters.status, filters.severity, filters.search]);
  useEffect(() => { const timer = setTimeout(load, 250); const refresh = () => load(); window.addEventListener("superadmin:refresh", refresh); return () => { clearTimeout(timer); window.removeEventListener("superadmin:refresh", refresh); }; }, [load]);
  const updateIssue = async (issue, patch) => {
    try { await apiPatch(`/platform/superadmin/issues/${issue.id}`, patch); setSelected(null); await load(); }
    catch (e) { setError(e.message || "Unable to update issue."); }
  };
  return <section className="sa-ops-page">
    <PageHeader icon={Activity} title="Central issue tracking" description="Review backend failures captured across the platform and track their resolution." onRefresh={load} refreshing={loading}/>
    {error && <Notice error={error} clear={() => setError("")}/>}
    <div className="sa-ops-metrics"><div><span>Open</span><strong>{counts.OPEN || 0}</strong></div><div><span>In progress</span><strong>{counts.IN_PROGRESS || 0}</strong></div><div><span>Resolved</span><strong>{counts.RESOLVED || 0}</strong></div><div><span>Ignored</span><strong>{counts.IGNORED || 0}</strong></div></div>
    <div className="sa-ops-filters"><label className="sa-ops-search"><Search size={16}/><input placeholder="Search message, school, module or endpoint" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })}/></label><select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">All statuses</option><option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option><option value="IGNORED">Ignored</option></select><select value={filters.severity} onChange={(e) => setFilters({ ...filters, severity: e.target.value })}><option value="">All severity</option><option value="CRITICAL">Critical</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select></div>
    {loading ? <div className="sa-ops-empty"><RefreshCw className="sa-spin"/> Loading issue log…</div> : issues.length === 0 ? <div className="sa-ops-empty"><Check size={25}/><strong>No matching issues</strong><span>Backend 5xx failures will appear here automatically.</span></div> : <div className="sa-ops-issue-list">{issues.map((issue) => <button className="sa-ops-issue" key={issue.id} onClick={() => setSelected(issue)}><span className={`sa-ops-severity severity-${issue.severity.toLowerCase()}`}><CircleAlert size={16}/></span><span className="sa-ops-issue-main"><strong>{issue.title}</strong><small>{issue.school?.name || "Platform-wide"} · {issue.module || "unknown module"} · {dateTime(issue.createdAt)}</small><span>{issue.message}</span></span><span className={`sa-ops-pill status-${issue.status.toLowerCase()}`}>{issue.status.replace("_", " ")}</span></button>)}</div>}
    {selected && <div className="sa-ops-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}><section className="sa-ops-modal"><div className="sa-ops-card-title"><div><h3>Issue details</h3><small>{selected.id}</small></div><button className="sa-ops-icon-btn" onClick={() => setSelected(null)}><X size={17}/></button></div><dl className="sa-ops-detail-grid"><div><dt>School</dt><dd>{selected.school?.name || "Platform-wide"}</dd></div><div><dt>Module</dt><dd>{selected.module || "—"}</dd></div><div><dt>Severity</dt><dd>{selected.severity}</dd></div><div><dt>HTTP status</dt><dd>{selected.statusCode || "—"}</dd></div><div><dt>Endpoint</dt><dd>{selected.requestMethod} {selected.requestPath}</dd></div><div><dt>Occurred</dt><dd>{dateTime(selected.createdAt)}</dd></div><div><dt>User role</dt><dd>{selected.userRole || "Unauthenticated"}</dd></div><div><dt>Error code</dt><dd>{selected.errorCode || "—"}</dd></div></dl><div className="sa-ops-issue-message"><strong>Error message</strong><p>{selected.message}</p></div>{selected.resolution && <div className="sa-ops-issue-message"><strong>Resolution notes</strong><p>{selected.resolution}</p></div>}<label className="sa-ops-resolution-label">Resolution notes<textarea rows={3} maxLength={4000} defaultValue={selected.resolution || ""} id="sa-issue-resolution" placeholder="Describe the fix or investigation result…"/></label><div className="sa-ops-modal-actions"><select value={selected.status} onChange={(e) => setSelected({ ...selected, status: e.target.value })}><option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option><option value="IGNORED">Ignored</option></select><button className="sa-ops-primary" onClick={() => updateIssue(selected, { status: selected.status, resolution: document.getElementById("sa-issue-resolution")?.value || "" })}><Check size={15}/> Save issue</button></div></section></div>}
  </section>;
}
