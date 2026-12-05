import React, { useEffect, useState } from "react";
import { apiGet, clearApiSession } from "./api.js";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, CalendarDays, BookOpen, FileText,
  ClipboardList, MessageCircleQuestion, ClipboardCheck, TrendingUp,
  CalendarCheck, Award, Trophy, Bell, Dumbbell, Menu,
  ChevronDown, GraduationCap, MoreHorizontal, Plus, X,
  Send, LogOut, Settings, Bus, DollarSign, Wallet
} from "lucide-react";
import { subjects, allNotices } from "./data.js";

/* ─── Route map ─────────────────────────────────────────────────────────── */
export const ROUTES = {
  "Dashboard": "/student/dashboard",
  "Schedule": "/student/dashboard/schedule",
  "Homework": "/student/dashboard/homework",
  "Attendance": "/student/dashboard/attendance",
  "Subjects": "/student/dashboard/subjects",
  "Syllabus": "/student/dashboard/syllabus",
  "Notes": "/student/dashboard/notes",
  "Doubt Forum": "/student/dashboard/doubt-forum",
  "Performance": "/student/dashboard/performance",
  "Exam Schedule": "/student/dashboard/exam-schedule",
  "Results": "/student/dashboard/results",
  "Certificates": "/student/dashboard/certificates",
  "Notices": "/student/dashboard/notices",
  "Sports & Activities": "/student/dashboard/sports",
  "Fee Management": "/student/dashboard/fee-management",
  "Transport": "/student/dashboard/transport",
  
  // Legacy routes for backward compatibility
  "School Timing": "/student/dashboard/school-timing",
  "Timetable": "/student/dashboard/timetable",
  "Announcements": "/student/dashboard/announcements",
  "Class Announcements": "/student/dashboard/class-announcements",
};

const navSections = [
  {
    title: "MAIN",
    items: [
      [LayoutDashboard, "Dashboard"],
      [CalendarDays, "Schedule"],
      [ClipboardList, "Homework"],
      [ClipboardCheck, "Attendance"]
    ]
  },
  {
    title: "ACADEMICS",
    items: [
      [BookOpen, "Subjects"],
      [FileText, "Syllabus"],
      [FileText, "Notes"],
      [MessageCircleQuestion, "Doubt Forum"]
    ]
  },
  {
    title: "PERFORMANCE",
    items: [
      [TrendingUp, "Performance"],
      [CalendarCheck, "Exam Schedule"],
      [Award, "Results"],
      [Trophy, "Certificates"]
    ]
  },
  {
    title: "CAMPUS",
    items: [
      [Bell, "Notices"],
      [Dumbbell, "Sports & Activities"]
    ]
  },
  {
    title: "SERVICES",
    items: [
      [Wallet, "Fee Management"],
      [Bus, "Transport"]
    ]
  }
];

/* ─── Shared Modal ───────────────────────────────────────────────────────── */
export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal-box${wide?" modal-wide":""}`} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="modal-close" onClick={onClose}><X size={20}/></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

/* ─── Shared Toast ───────────────────────────────────────────────────────── */
export function Toast({ message, onClose }) {
  React.useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  return <div className="toast">{message}</div>;
}

/* ─── Layout ─────────────────────────────────────────────────────────────── */
export default function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [leaveDate, setLeaveDate] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [doubtText, setDoubtText] = useState("");
  const [doubtSubject, setDoubtSubject] = useState("Computer Science");
  const [quickAction, setQuickAction] = useState("");
  const [backendReady, setBackendReady] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [schoolName, setSchoolName] = useState("Loading...");

  // Keep the dashboard content hidden until the API can authenticate against
  // the seeded database. Check once on mount, then verify periodically.
  // Reduced frequency to avoid rate limiting (100 requests per 15 minutes)
  useEffect(() => {
    let active = true;
    let checking = false;
    const verifyBackend = async () => {
      if (checking) return;
      checking = true;
      try {
        const response = await apiGet("/auth/me");
        if (active) {
          setBackendReady(true);
          // Extract user profile and school name from response
          const userData = response.data || response;
          setUserProfile(userData);
          setSchoolName(userData.school?.name || "School");
        }
      } catch {
        if (active) {
          setBackendReady(false);
          setSchoolName("School");
        }
      } finally {
        checking = false;
      }
    };
    verifyBackend();
    // Changed from 5000ms (5 sec) to 60000ms (1 min) to avoid rate limiting
    // 100 requests per 15 min limit / 60 sec interval = max 15 requests in 15 min
    const intervalId = window.setInterval(verifyBackend, 60000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const showToast = msg => setToast(msg);
  const closeModal = () => setModal(null);

  // Find active label by exact pathname match (sort by path length to match most specific first)
  const activeLabel = Object.entries(ROUTES)
    .sort(([,a], [,b]) => b.length - a.length) // Sort by path length descending (longest first)
    .find(([,v]) => v === location.pathname)?.[0] || "Dashboard";

  const navTo = (label) => {
    const route = ROUTES[label];
    if (route) navigate(route);
    setMobileMenuOpen(false);
  };

  const handleLeaveSubmit = () => {
    if (!leaveDate || !leaveReason) { showToast("Please fill all fields."); return; }
    closeModal(); setLeaveDate(""); setLeaveReason("");
    showToast("✓ Leave application submitted successfully!");
  };

  const ctx = { showToast, setModal, navigate };

  return (
    <div className="app">
      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><GraduationCap size={22}/></div>
          <div><strong>{schoolName}</strong><span>Student ERP Portal</span></div>
        </div>
        <div className="sidebar-content">
          {navSections.map(section => (
            <div className="nav-section" key={section.title}>
              <div className="nav-title">{section.title}</div>
              {section.items.map(([Icon, label]) => (
                <div
                  className={`nav-item${activeLabel === label ? " selected" : ""}`}
                  key={label}
                  onClick={() => navTo(label)}
                >
                  <Icon size={16}/><span>{label}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="sidebar-footer">
          <button 
            className="sidebar-logout-btn"
            onClick={() => {
              if (window.confirm('Are you sure you want to logout?')) {
                clearApiSession();
                window.location.reload();
              }
            }}
          >
            <LogOut size={16}/>
            <span>Logout</span>
          </button>
        </div>
        <div className="sidebar-user" onClick={() => backendReady && setModal("profile")} style={{cursor: backendReady ? "pointer" : "default"}}>
          <div className="avatar small">
            {backendReady && userProfile?.firstName?.[0]}{backendReady && userProfile?.lastName?.[0]}
          </div>
          <div>
            <strong>{backendReady ? `${userProfile?.firstName || ''} ${userProfile?.lastName || ''}`.trim() || "Student" : ""}</strong>
            <span>{backendReady ? userProfile?.role || "Student" : ""}</span>
          </div>
          <MoreHorizontal size={17}/>
        </div>
      </aside>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="mobile-menu-overlay" onClick={() => setMobileMenuOpen(false)}>
          <div className="mobile-menu" onClick={e => e.stopPropagation()}>
            <div className="mobile-menu-header">
              <div className="brand">
                <div className="brand-icon"><GraduationCap size={19}/></div>
                <div><strong>{schoolName}</strong><span>Student ERP Portal</span></div>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} style={{background:"none",border:"none",cursor:"pointer"}}><X size={21}/></button>
            </div>
            <div className="mobile-menu-content">
              {navSections.map(section => (
                <div className="nav-section" key={section.title}>
                  <div className="nav-title">{section.title}</div>
                  {section.items.map(([Icon, label]) => (
                    <div
                      className={`nav-item${activeLabel === label ? " selected" : ""}`}
                      key={label}
                      onClick={() => navTo(label)}
                    >
                      <Icon size={16}/><span>{label}</span>
                    </div>
                  ))}
                </div>
              ))}
              <div className="mobile-menu-footer">
                <button 
                  className="mobile-logout-btn"
                  onClick={() => {
                    if (window.confirm('Are you sure you want to logout?')) {
                      clearApiSession();
                      window.location.reload();
                    }
                  }}
                >
                  <LogOut size={16}/>
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="main-wrapper">
        {/* Desktop Header */}
        <header className="desktop-header">
          <div style={{ flex: 1 }}></div>
          <div className="header-right">
            <button className="quick-action" onClick={() => backendReady && setModal("quickaction")}><Plus size={17}/>Quick Action</button>
            <button style={{background:"none",border:"none",cursor:backendReady ? "pointer" : "default",display:"flex",alignItems:"center"}} onClick={() => backendReady && setModal("notifications")}><Bell size={18}/></button>
            <div className="profile" style={{cursor:backendReady ? "pointer" : "default"}} onClick={() => backendReady && setModal("profile")}>
              <div className="avatar">
                {backendReady && userProfile?.firstName?.[0]}{backendReady && userProfile?.lastName?.[0]}
              </div>
              <div>
                <strong>{backendReady ? `${userProfile?.firstName || ''} ${userProfile?.lastName || ''}`.trim() || "Student" : ""}</strong>
                <span>{backendReady ? userProfile?.role || "Student" : ""}</span>
              </div>
              <ChevronDown size={14}/>
            </div>
          </div>
        </header>

        {/* Mobile Header */}
        <header className="mobile-header">
          <button style={{background:"none",border:"none",cursor:"pointer"}} onClick={() => setMobileMenuOpen(true)}><Menu size={22}/></button>
          <div className="mobile-brand">
            <div className="brand-icon"><GraduationCap size={17}/></div>
            <div><strong>{schoolName}</strong><span>School ERP</span></div>
          </div>
          <div className="mobile-header-right">
            <button style={{background:"none",border:"none",cursor:backendReady ? "pointer" : "default"}} onClick={() => backendReady && setModal("notifications")}><Bell size={20}/></button>
            <div className="avatar" style={{cursor:backendReady ? "pointer" : "default"}} onClick={() => backendReady && setModal("profile")}>
              {backendReady && userProfile?.firstName?.[0]}{backendReady && userProfile?.lastName?.[0]}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="page-content">
          {backendReady ? React.cloneElement(children, { showToast, setModal }) : <div aria-hidden="true" style={{ minHeight: "75vh" }} />}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-bottom-nav">
        {[
          [LayoutDashboard, "Home", "/student/dashboard"],
          [ClipboardList, "Homework", "/student/dashboard/homework"],
          [Bell, "Notices", "/student/dashboard/notices"],
          [TrendingUp, "Performance", "/student/dashboard/performance"],
          [MoreHorizontal, "More", null]
        ].map(([Icon, label, route]) => (
          <div key={label}
            className={location.pathname === route ? "active" : ""}
            style={{cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3}}
            onClick={() => route ? navigate(route) : setModal("quickaction")}
          >
            <Icon size={19}/><span>{label}</span>
          </div>
        ))}
      </nav>

      {/* ─── Global Modals ─── */}
      {backendReady && modal === "quickaction" && (
        <Modal title="Quick Action" onClose={closeModal}>
          <p className="modal-desc">Jump to a section or launch a task quickly.</p>
          <div className="quick-action-grid">
            {[
              ["📋 Homework", "/student/dashboard/homework"],
              ["📅 Schedule", "/student/dashboard/schedule"],
              ["📊 Performance", "/student/dashboard/performance"],
              ["🎯 Attendance", "/student/dashboard/attendance"],
              ["📖 Subjects", "/student/dashboard/subjects"],
              ["📝 Notes", "/student/dashboard/notes"],
              ["❓ Ask Doubt", "/student/dashboard/doubt-forum"],
              ["🏆 Results", "/student/dashboard/results"],
              ["🔔 Notices", "/student/dashboard/notices"],
              ["💰 Fees", "/student/dashboard/fee-management"],
              ["🚌 Transport", "/student/dashboard/transport"],
              ["⚽ Sports", "/student/dashboard/sports"]
            ].map(([label, route]) => (
              <button key={label} className="qa-option" onClick={() => { navigate(route); closeModal(); showToast(`Opening ${label.replace(/[^\w\s]/g, '')}...`); }}>
                {label}
              </button>
            ))}
          </div>
        </Modal>
      )}

      {backendReady && modal === "notifications" && (
        <Modal title="Notifications" onClose={closeModal}>
          <div className="notif-list">
            {[{icon:"🔔",text:"Term Finals begin in 12 days. Start revising!",time:"Just now"},{icon:"📋",text:"Homework: Physics Assignment due today at 05:00 PM.",time:"2 hrs ago"},{icon:"🏆",text:"School Football Championship this Thursday.",time:"Yesterday"},{icon:"📌",text:"Science Olympiad synopsis due this Friday.",time:"Yesterday"},{icon:"📅",text:"PTM rescheduled to March 22nd.",time:"2 days ago"},].map((n,i) => (
              <div className="notif-item" key={i}><span className="notif-icon">{n.icon}</span><div><p>{n.text}</p><small>{n.time}</small></div></div>
            ))}
          </div>
          <div className="modal-actions"><button className="modal-btn-secondary" onClick={closeModal}>Close</button></div>
        </Modal>
      )}

      {backendReady && modal === "profile" && (
        <Modal title="Student Profile" onClose={closeModal}>
          <div className="profile-modal-content">
            <div className="profile-avatar-lg">
              {userProfile?.firstName?.[0]}{userProfile?.lastName?.[0]}
            </div>
            <h3>{userProfile?.firstName} {userProfile?.lastName}</h3>
            <p>
              {userProfile?.student?.grade && `Grade ${userProfile.student.grade}`}
              {userProfile?.student?.section && `-${userProfile.student.section}`}
              {userProfile?.student?.rollNumber && ` • Roll No. ${userProfile.student.rollNumber}`}
              {schoolName && ` • ${schoolName}`}
            </p>
          </div>
          <div className="profile-details">
            {[
              ["Email", userProfile?.email || "N/A"],
              ["Username", userProfile?.username || "N/A"],
              ["Role", userProfile?.role || "STUDENT"],
              ...(userProfile?.student ? [
                ["Grade", userProfile.student.grade || "N/A"],
                ["Section", userProfile.student.section || "N/A"],
                ["Roll No.", userProfile.student.rollNumber || "N/A"]
              ] : [])
            ].map(([k, v]) => (
              <div className="profile-row" key={k}><span>{k}</span><strong>{v}</strong></div>
            ))}
          </div>
          <div className="modal-actions">
            <button className="modal-btn-secondary" onClick={() => { closeModal(); clearApiSession(); window.location.reload(); }}><LogOut size={14}/>Sign Out</button>
            <button className="modal-btn-primary" onClick={() => { closeModal(); showToast("✓ Settings opened!"); }}><Settings size={14}/>Settings</button>
          </div>
        </Modal>
      )}

      {backendReady && modal === "leave" && (
        <Modal title="Apply for Leave" onClose={closeModal}>
          <p className="modal-desc">Submit a leave application to your homeroom teacher.</p>
          <label>Leave Date</label>
          <input type="date" className="modal-input" value={leaveDate} onChange={e => setLeaveDate(e.target.value)}/>
          <label>Reason for Leave</label>
          <textarea className="modal-textarea" placeholder="Describe the reason..." value={leaveReason} onChange={e => setLeaveReason(e.target.value)}/>
          <div className="modal-actions">
            <button className="modal-btn-secondary" onClick={closeModal}>Cancel</button>
            <button className="modal-btn-primary" onClick={handleLeaveSubmit}><Send size={14}/>Submit Application</button>
          </div>
        </Modal>
      )}

      {toast && <Toast message={toast} onClose={() => setToast(null)}/>}
    </div>
  );
}
