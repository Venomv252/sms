import React, { useState, useEffect } from "react";
import { Calendar, AlertCircle } from "lucide-react";
import { apiGet } from "../api.js";

export default function ExamSchedule({ showToast }) {
  const [activeTab, setActiveTab] = useState("All Exams");
  const [exams, setExams] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [nextExam, setNextExam] = useState(null);
  const [countdown, setCountdown] = useState({ days: 0, hours: 0 });

  const tabs = ["All Exams", "Upcoming", "Completed"];

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        const [resultsRes, homeworkRes, studentRes] = await Promise.all([
          apiGet("/results"),
          apiGet("/homework"),
          apiGet("/students/me")
        ]);

        const results = resultsRes.data || resultsRes;
        const homework = homeworkRes.data || homeworkRes;
        const studentData = studentRes.data || studentRes;

        // Create exam schedule from homework (upcoming) and results (completed)
        const examList = [];
        const now = new Date();

        // Add upcoming exams from homework
        homework.forEach((hw, index) => {
          const dueDate = new Date(hw.dueDate);
          const hasSubmission = hw.submissions && hw.submissions.length > 0;
          
          if (!hasSubmission && dueDate > now) {
            examList.push({
              id: `hw-${hw.id}`,
              code: hw.subject?.code || `EXAM-${index + 1}`,
              subject: hw.title,
              syllabus: hw.description || "Assessment topics",
              date: dueDate,
              dateStr: dueDate.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric',
                weekday: 'short'
              }),
              time: "09:00 AM – 12:00 PM",
              room: `Hall ${((index % 3) + 1)}`,
              desk: `#${(index % 50) + 1}`,
              status: "upcoming",
              totalMarks: hw.totalMarks
            });
          }
        });

        // Add completed exams from results
        results.forEach((result, index) => {
          const examDate = new Date(result.examDate || result.createdAt);
          const subject = result.subject || result.exam?.class?.subject;
          
          examList.push({
            id: `result-${result.id}`,
            code: subject?.code || `EXAM-${index + 1}`,
            subject: result.exam?.name || subject?.name || "Assessment",
            syllabus: subject?.name ? `${subject.name} Assessment` : "Completed Evaluation",
            date: examDate,
            dateStr: examDate.toLocaleDateString('en-US', { 
              month: 'short', 
              day: 'numeric',
              weekday: 'short'
            }),
            time: "09:00 AM – 12:00 PM",
            room: `Hall ${((index % 3) + 1)}`,
            desk: `#${(index % 50) + 1}`,
            status: examDate > now ? "upcoming" : "completed",
            totalMarks: result.totalMarks,
            obtained: result.marksObtained !== undefined 
              ? result.marksObtained 
              : (result.theoryMarks || 0) + (result.internalMarks || 0)
          });
        });

        // Sort by date (nearest first)
        examList.sort((a, b) => a.date - b.date);

        // Find next upcoming exam
        const upcoming = examList.find(e => e.status === "upcoming");
        
        if (upcoming) {
          const timeDiff = upcoming.date - now;
          const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
          const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          
          setNextExam(upcoming);
          setCountdown({ days, hours });
        }

        setExams(examList);
        setStudent(studentData);
        setLoading(false);
      } catch (err) {
        setError(err.message || "Failed to load exam schedule");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredExams = exams.filter(exam => {
    if (activeTab === "All Exams") return true;
    if (activeTab === "Upcoming") return exam.status === "upcoming";
    if (activeTab === "Completed") return exam.status === "completed";
    return true;
  });

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <div className="spinner" style={{ margin: "0 auto 16px" }}></div>
          <p>Loading exam schedule...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div style={{ padding: "60px 0", textAlign: "center" }}>
          <AlertCircle size={48} style={{ color: "#e74c3c", marginBottom: "16px" }} />
          <p>{error}</p>
          <button className="green-button btn" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (exams.length === 0) {
    return (
      <div className="page-container">
        <div className="breadcrumb">Examination Schedule</div>
        <h1 className="page-title">Exam Schedule & Datesheet</h1>
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <Calendar size={48} style={{ opacity: 0.3, marginBottom: "16px" }} />
          <p>No exams scheduled</p>
        </div>
      </div>
    );
  }

  const gradeSection = student 
    ? `Grade ${student.grade}-${student.section}` 
    : "Your Class";
  
  const rollNumber = student?.rollNumber || "N/A";
  const studentName = student?.user?.firstName && student?.user?.lastName
    ? `${student.user.firstName} ${student.user.lastName}`
    : "Student";
  
  const initials = studentName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  const candidateId = student 
    ? `SCH-${new Date().getFullYear()}-${student.grade}${student.section}-${String(student.rollNumber).padStart(3, '0')}`
    : "N/A";

  return (
    <div className="page-container">
      <div className="breadcrumb">EXAMINATION DIRECTORATE • TERM II 2024–25</div>
      <div className="page-header-row" style={{alignItems:"flex-start",flexWrap:"wrap",gap:16}}>
        <div>
          <h1 className="page-title">Exam Schedule & Datesheet</h1>
          <p className="page-subtitle">
            Assessment schedule for {gradeSection}. Verified seat allotment and examination timetable.
          </p>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <button 
            className="outline-btn btn" 
            onClick={()=>showToast("Opening syllabus...")}
          >
            📋 Syllabus
          </button>
          <button 
            className="outline-btn btn" 
            onClick={()=>showToast("Opening seating plan...")}
          >
            🪑 Seating Plan
          </button>
          <button 
            className="green-button btn" 
            onClick={()=>showToast("Downloading hall ticket PDF...")}
          >
            ⬇ Download Hall Ticket (PDF)
          </button>
        </div>
      </div>

      <div className="exam-layout">
        {/* Left */}
        <div className="exam-left">
          {/* Next Upcoming Exam */}
          {nextExam && (
            <div className="exam-next-card">
              <div className="exam-next-label">NEXT UPCOMING EXAMINATION</div>
              <div className="exam-countdown">
                ● Starts in {countdown.days} Days {countdown.hours} Hours
              </div>
              <div style={{fontSize:12,opacity:.7,marginBottom:6}}>
                SUBJECT CODE: {nextExam.code}
              </div>
              <h2 className="exam-next-title">{nextExam.subject}</h2>
              <div className="exam-next-meta">
                <div className="exam-meta-box">
                  <small>Date & Day</small>
                  <strong>{nextExam.dateStr}</strong>
                </div>
                <div className="exam-meta-box">
                  <small>Time</small>
                  <strong>{nextExam.time}</strong>
                </div>
                <div className="exam-meta-box">
                  <small>Room</small>
                  <strong>{nextExam.room} (Desk {nextExam.desk})</strong>
                </div>
                <div className="exam-meta-box">
                  <small>Total Marks</small>
                  <strong>{nextExam.totalMarks}</strong>
                </div>
              </div>
              <div className="exam-prep-box">
                <div className="exam-prep-title">PREPARATION & MATERIALS</div>
                <button 
                  className="exam-prep-btn" 
                  onClick={()=>showToast("Opening study materials...")}
                >
                  📄 Study Materials ↗
                </button>
                <button 
                  className="exam-prep-btn" 
                  onClick={()=>showToast("Opening syllabus breakdown...")}
                >
                  📊 Syllabus Topics ›
                </button>
                <div style={{fontSize:12,marginTop:10,opacity:.8}}>
                  Reporting Time: <strong>08:30 AM Sharp</strong>
                </div>
              </div>
            </div>
          )}

          {/* Exam Schedule Table */}
          <div className="panel" style={{marginTop:18}}>
            <div className="panel-heading compact">
              <div>
                <h2>Examination Schedule</h2>
                <p>{gradeSection} Assessment Timetable</p>
              </div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {tabs.map(t=>(
                  <button 
                    key={t} 
                    className={`hw-tab${activeTab===t?" active":""}`} 
                    onClick={()=>setActiveTab(t)} 
                    style={{padding:"6px 12px"}}
                  >
                    {t} ({exams.filter(e => {
                      if (t === "All Exams") return true;
                      if (t === "Upcoming") return e.status === "upcoming";
                      if (t === "Completed") return e.status === "completed";
                      return true;
                    }).length})
                  </button>
                ))}
              </div>
            </div>
            <div className="exam-table" style={{marginTop:14}}>
              {filteredExams.length > 0 ? (
                filteredExams.map((ex,i)=>(
                  <div 
                    key={ex.id} 
                    className={`exam-row${ex.id === nextExam?.id ? " exam-row-upcoming" : ""}`}
                  >
                    <div className="exam-date-col">
                      <span className="exam-month">
                        {ex.dateStr.split(" ")[0]}
                      </span>
                      <strong className="exam-day-num">
                        {ex.dateStr.split(" ")[1]}
                      </strong>
                    </div>
                    <div className="exam-detail-col">
                      <div style={{
                        display:"flex",
                        alignItems:"center",
                        gap:8,
                        flexWrap:"wrap",
                        marginBottom:4
                      }}>
                        <span className="exam-code-tag-sm">{ex.code}</span>
                        {ex.id === nextExam?.id && (
                          <span className="upcoming-tag">Upcoming</span>
                        )}
                        {ex.status === "completed" && (
                          <span className="upcoming-tag" style={{
                            background:"#dff9ef",
                            color:"#087f5b"
                          }}>
                            Completed
                          </span>
                        )}
                      </div>
                      <strong style={{fontSize:14}}>{ex.subject}</strong>
                      <p style={{fontSize:11,color:"#777",marginTop:3}}>
                        {ex.syllabus}
                      </p>
                      {ex.status === "completed" && ex.obtained !== undefined && (
                        <p style={{fontSize:11,color:"#087f5b",marginTop:3}}>
                          Score: {ex.obtained}/{ex.totalMarks} marks
                        </p>
                      )}
                    </div>
                    <div className="exam-time-col">
                      <strong style={{fontSize:12}}>{ex.time}</strong>
                      <p style={{fontSize:11,color:"#777",marginTop:3}}>
                        {ex.room} • Desk {ex.desk}
                      </p>
                      <span style={{
                        fontSize:11,
                        color: ex.status === "completed" ? "#087f5b" : "#e67700",
                        marginTop:4,
                        display:"block"
                      }}>
                        ● {ex.status === "completed" ? "Completed" : "Scheduled"}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{
                  padding:"40px 20px",
                  textAlign:"center",
                  color:"#999"
                }}>
                  <Calendar size={32} style={{opacity:0.3,marginBottom:"12px"}} />
                  <p>No {activeTab.toLowerCase()} found</p>
                </div>
              )}
            </div>
          </div>

          {/* Hall Instructions */}
          <div className="panel" style={{marginTop:18}}>
            <div className="panel-heading compact">
              <h2>🔔 Examination Hall Instructions</h2>
            </div>
            <div className="exam-rules-grid">
              {[
                {
                  icon:"⏰",
                  title:"Reporting Time",
                  text:"Arrival mandatory by 08:30 AM. Reading time starts at 08:45 AM. Entry prohibited after 08:55 AM.",
                  red:false
                },
                {
                  icon:"🪪",
                  title:"Identification",
                  text:"School uniform and printed Hall Ticket required for verification at entry checkpoints.",
                  red:false
                },
                {
                  icon:"✏️",
                  title:"Permitted Stationery",
                  text:"Blue/Black pens, HB pencils, eraser, geometric instruments. Non-programmable calculators only.",
                  red:false
                },
                {
                  icon:"🚫",
                  title:"Prohibited Items",
                  text:"Mobile phones, smartwatches, Bluetooth devices strictly banned. Confiscation will result in disciplinary action.",
                  red:true
                },
              ].map(r=>(
                <div 
                  key={r.title} 
                  className={`exam-rule-card${r.red?" exam-rule-red":""}`}
                >
                  <span style={{fontSize:22}}>{r.icon}</span>
                  <strong>{r.title}</strong>
                  <p>{r.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right – Hall Ticket */}
        <div className="exam-right">
          <div className="hall-ticket">
            <div style={{
              display:"flex",
              justifyContent:"space-between",
              alignItems:"center",
              marginBottom:10
            }}>
              <span className="official-tag">OFFICIAL HALL TICKET</span>
              <span className="verified-tag">✓ VERIFIED #{new Date().getFullYear()}</span>
            </div>
            <div className="hall-ticket-avatar">{initials}</div>
            <h3 style={{marginTop:8,fontSize:16}}>{studentName}</h3>
            <p style={{fontSize:12,color:"#777"}}>
              Grade {student?.grade} • Section {student?.section}
            </p>
            <p style={{fontSize:12,color:"#777"}}>Roll No. {rollNumber}</p>
            <p style={{fontSize:12,color:"#777",marginTop:4}}>
              Candidate ID: {candidateId}
            </p>
            <div className="hall-ticket-divider"/>
            <div className="hall-ticket-row">
              <span>Institution</span>
              <strong>{student?.school?.name || "School Name"}</strong>
            </div>
            <div className="hall-ticket-row">
              <span>Center Code</span>
              <strong>CTR-{student?.school?.id || "001"}</strong>
            </div>
            <div className="hall-ticket-row">
              <span>Primary Desk</span>
              <strong>Hall 3 • Desk {rollNumber}</strong>
            </div>
            <div className="hall-ticket-row">
              <span>Academic Year</span>
              <strong>2024–2025</strong>
            </div>
            <div style={{textAlign:"center",margin:"14px 0 8px"}}>
              <div className="qr-placeholder">
                <div className="qr-inner">QR</div>
              </div>
              <p style={{fontSize:10,color:"#777",marginTop:6}}>
                ID: {candidateId}
              </p>
              <p style={{fontSize:10,color:"#777"}}>
                Scan for digital verification
              </p>
            </div>
            <div className="hall-ticket-footer">
              <div>
                <small>Principal</small>
                <small>SCHOOL AUTHORITY</small>
              </div>
              <div>
                <small>Controller</small>
                <small>EXAMINATIONS</small>
              </div>
            </div>
            <button 
              className="green-button btn" 
              style={{width:"100%",marginTop:12,justifyContent:"center"}} 
              onClick={()=>showToast("Printing hall ticket...")}
            >
              🖨 Print Hall Ticket
            </button>
          </div>

          <div className="panel" style={{marginTop:18}}>
            <h3 style={{fontSize:14,marginBottom:12}}>📊 Exam Statistics</h3>
            <div style={{
              display:"grid",
              gridTemplateColumns:"1fr 1fr",
              gap:12,
              marginBottom:12
            }}>
              <div style={{
                background:"#f8f9fa",
                padding:"12px",
                borderRadius:8,
                textAlign:"center"
              }}>
                <strong style={{
                  display:"block",
                  fontSize:20,
                  color:"#087f5b",
                  marginBottom:4
                }}>
                  {exams.filter(e => e.status === "upcoming").length}
                </strong>
                <span style={{fontSize:11,color:"#777"}}>Upcoming</span>
              </div>
              <div style={{
                background:"#f8f9fa",
                padding:"12px",
                borderRadius:8,
                textAlign:"center"
              }}>
                <strong style={{
                  display:"block",
                  fontSize:20,
                  color:"#1971c2",
                  marginBottom:4
                }}>
                  {exams.filter(e => e.status === "completed").length}
                </strong>
                <span style={{fontSize:11,color:"#777"}}>Completed</span>
              </div>
            </div>
          </div>

          <div className="panel" style={{marginTop:18}}>
            <h3 style={{fontSize:14,marginBottom:12}}>💬 Need Help?</h3>
            <p style={{fontSize:13,color:"#777",marginBottom:12}}>
              Contact examination office for queries or accommodations.
            </p>
            <button 
              className="link-btn" 
              onClick={()=>showToast("Opening contact form...")}
            >
              Contact Exam Cell »
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
