import React, { useState, useEffect } from "react";
import { apiGet } from "../api.js";
import BackendDataPanel from "../components/BackendDataPanel.jsx";

const dayNames = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const shortDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const subjectColors = {
  "Mathematics": "#1971c2",
  "English": "#e67700",
  "Science": "#087f5b",
  "Chemistry": "#d63333",
  "History": "#7048e8",
  "Computer Science": "#087f5b",
  "Social Studies": "#495057",
  "Physical Education": "#2f9e44",
  "Arts": "#c2255c",
  "Physics": "#3b5bdb",
  "Hindi": "#868e96",
  "Biology": "#2f9e44"
};

export default function Schedule({ showToast }) {
  const [view, setView] = useState("Week");
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clickedClass, setClickedClass] = useState(null);
  const [currentDayIndex, setCurrentDayIndex] = useState(new Date().getDay() || 7); // 0=Sunday, 1=Monday, etc.

  useEffect(() => {
    loadSchedules();
  }, []);

  const loadSchedules = async () => {
    try {
      setLoading(true);
      const response = await apiGet("/schedules");
      const data = response.data || response || [];
      setSchedules(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error loading schedules:", error);
      showToast?.("Failed to load schedule");
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  };

  const getScheduleCell = (dayOfWeek, period) => {
    return schedules.find(s => s.dayOfWeek === dayOfWeek && s.period === period);
  };

  const getTodaySchedules = () => {
    const today = dayNames[currentDayIndex - 1];
    return schedules.filter(s => s.dayOfWeek === today).sort((a, b) => a.period - b.period);
  };

  const getNextClass = () => {
    const today = dayNames[currentDayIndex - 1];
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    const todayClasses = getTodaySchedules();
    return todayClasses.find(c => c.startTime > currentTime) || null;
  };

  // Get unique periods across all days
  const allPeriods = [...new Set(schedules.map(s => s.period))].sort((a, b) => a - b);
  
  // Get visible days (usually Mon-Fri)
  const visibleDays = dayNames.slice(0, 5); // Monday to Friday

  const nextClass = getNextClass();

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: "60px 0", textAlign: "center" }}>
          <div className="spinner" style={{ margin: "0 auto 16px" }}></div>
          <p>Loading schedule...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <BackendDataPanel 
        endpoint="/schedules" 
        title="Timetable entries from database" 
        fields={[
          { key: "dayOfWeek", label: "Day" }, 
          { key: "period", label: "Period" }, 
          { key: "startTime", label: "Starts" }, 
          { key: "endTime", label: "Ends" }, 
          { key: "class.subject.name", label: "Subject" }, 
          { key: "room", label: "Room" }
        ]} 
      />
      
      <div className="page-header-row" style={{ flexWrap: "wrap", gap: 14 }}>
        <div>
          <h1 className="page-title">Schedule & Timetable</h1>
          <p className="page-subtitle">Your weekly class schedule</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button className="outline-btn btn" onClick={() => window.print()}>📄 Print</button>
          <button className="green-button btn" onClick={() => { loadSchedules(); showToast?.("Schedule refreshed!"); }}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Today's Next Class Pulse */}
      {nextClass && (
        <div className="schedule-pulse-bar">
          <span>🟢</span>
          <div>
            <strong>NEXT CLASS • {dayNames[currentDayIndex - 1]}</strong>
            <p>
              {nextClass.class?.subject?.name || "Class"} with{" "}
              {nextClass.class?.teacher?.user ? 
                `${nextClass.class.teacher.user.firstName} ${nextClass.class.teacher.user.lastName}` : 
                "Teacher"
              }
              {nextClass.room && ` • Room ${nextClass.room}`} • Period {nextClass.period} •{" "}
              {nextClass.startTime} – {nextClass.endTime}
            </p>
          </div>
        </div>
      )}

      {schedules.length === 0 ? (
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <p>No schedule available</p>
          <p style={{ fontSize: "13px", marginTop: "8px" }}>Contact your administrator to set up your class schedule</p>
        </div>
      ) : (
        <div className="schedule-layout">
          {/* Timetable */}
          <div className="schedule-table-wrap">
            {/* Header row */}
            <div className="sched-grid-header">
              <div className="sched-time-col" style={{ fontWeight: 700, fontSize: 10, color: "#999", padding: "10px 8px 10px 14px" }}>
                PERIOD
              </div>
              {visibleDays.map((day, idx) => {
                const isToday = idx === currentDayIndex - 1;
                return (
                  <div key={day} className={`sched-day-header${isToday ? " today-col" : ""}`}>
                    {shortDays[idx]}
                    {isToday && <strong>(TODAY)</strong>}
                  </div>
                );
              })}
            </div>

            {/* Period rows */}
            {allPeriods.map((period) => (
              <div key={period} className="sched-period-row">
                <div className="sched-time-col">
                  <span className="sched-period-label">P{period}</span>
                </div>
                {visibleDays.map((day, idx) => {
                  const cell = getScheduleCell(day, period);
                  const isToday = idx === currentDayIndex - 1;
                  const color = cell?.class?.subject?.name ? 
                    subjectColors[cell.class.subject.name] || "#333" : 
                    "transparent";
                  
                  return (
                    <div
                      key={day}
                      className={`sched-cell${isToday ? " today-col" : ""}${cell ? " clickable" : ""}`}
                      onClick={() => cell && setClickedClass(cell)}
                    >
                      {cell ? (
                        <div className="sched-cell-inner" style={{ borderLeft: `3px solid ${color}`, paddingLeft: 6 }}>
                          <span className="sched-subj-label" style={{ color }}>
                            {cell.class?.subject?.code || cell.class?.subject?.name || "Subject"}
                          </span>
                          <span className="sched-title" style={{ fontSize: "11px", fontWeight: 600 }}>
                            {cell.class?.subject?.name || "Class"}
                          </span>
                          <span className="sched-teacher" style={{ fontSize: "10px", color: "#777" }}>
                            {cell.class?.teacher?.user ? 
                              `${cell.class.teacher.user.firstName} ${cell.class.teacher.user.lastName}` : 
                              "Teacher"
                            }
                          </span>
                          {cell.room && (
                            <span className="sched-room" style={{ fontSize: "10px", color: "#999" }}>
                              Room {cell.room}
                            </span>
                          )}
                          <span style={{ fontSize: "10px", color: "#999", marginTop: "2px" }}>
                            {cell.startTime} – {cell.endTime}
                          </span>
                        </div>
                      ) : (
                        <div className="sched-empty">—</div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clicked class detail */}
      {clickedClass && (
        <div className="modal-overlay" onClick={() => setClickedClass(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{clickedClass.class?.subject?.name || "Class"}</h2>
              <button className="modal-close" onClick={() => setClickedClass(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 8 }}>
                <strong>Subject:</strong> {clickedClass.class?.subject?.name || "N/A"}
              </p>
              <p style={{ marginBottom: 8 }}>
                <strong>Code:</strong> {clickedClass.class?.subject?.code || "N/A"}
              </p>
              <p style={{ marginBottom: 8 }}>
                <strong>Teacher:</strong>{" "}
                {clickedClass.class?.teacher?.user ? 
                  `${clickedClass.class.teacher.user.firstName} ${clickedClass.class.teacher.user.lastName}` : 
                  "N/A"
                }
              </p>
              <p style={{ marginBottom: 8 }}>
                <strong>Room:</strong> {clickedClass.room || "N/A"}
              </p>
              <p style={{ marginBottom: 8 }}>
                <strong>Time:</strong> {clickedClass.startTime} – {clickedClass.endTime}
              </p>
              <p style={{ marginBottom: 8 }}>
                <strong>Period:</strong> {clickedClass.period}
              </p>
              <p style={{ marginBottom: 8 }}>
                <strong>Day:</strong> {clickedClass.dayOfWeek}
              </p>
              <p style={{ marginBottom: 8 }}>
                <strong>Class:</strong> Grade {clickedClass.class?.grade}-{clickedClass.class?.section}
              </p>
              <div className="modal-actions">
                <button className="modal-btn-secondary" onClick={() => setClickedClass(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
