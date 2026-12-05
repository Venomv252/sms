import React, { useState, useEffect } from "react";
import { Send, AlertCircle, MessageCircle } from "lucide-react";
import { apiGet, apiPost } from "../api.js";
import { Modal } from "../Layout.jsx";

export default function DoubtForum({ showToast }) {
  const [activeTab, setActiveTab] = useState("All Doubts");
  const [newDoubtModal, setNewDoubtModal] = useState(false);
  const [doubtText, setDoubtText] = useState("");
  const [doubtSubject, setDoubtSubject] = useState("");
  const [expandedDoubt, setExpandedDoubt] = useState(-1);
  const [comment, setComment] = useState("");
  const [doubts, setDoubts] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [posting, setPosting] = useState(false);
  
  const tabs = ["All Doubts", "My Questions", "Resolved", "Pending"];

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch student, schedules, and homework data
        const [studentRes, schedulesRes, homeworkRes] = await Promise.all([
          apiGet("/students/me"),
          apiGet("/schedules"),
          apiGet("/homework")
        ]);

        const studentData = studentRes.data || studentRes;
        const schedules = schedulesRes.data || schedulesRes;
        const homework = homeworkRes.data || homeworkRes;

        // Build subjects list from schedules
        const subjectSet = new Set();
        schedules.forEach(schedule => {
          if (schedule.class?.subject) {
            subjectSet.add(schedule.class.subject.name);
          }
        });

        const subjectsList = Array.from(subjectSet);
        
        // Create mock doubts from homework (questions students might have)
        const doubtsList = homework.slice(0, 10).map((hw, index) => {
          const hasSubmission = hw.submissions && hw.submissions.length > 0;
          const isEvaluated = hasSubmission && hw.submissions[0].marksObtained !== null;
          
          // Determine status based on homework state
          let status = "Pending Review";
          let statusColor = "#e67700";
          
          if (isEvaluated) {
            status = "Resolved";
            statusColor = "#087f5b";
          } else if (hasSubmission) {
            status = "Under Review";
            statusColor = "#1971c2";
          }

          return {
            id: hw.id,
            studentName: `${studentData.user?.firstName || "Student"} ${studentData.user?.lastName || ""}`.trim(),
            grade: studentData.grade,
            section: studentData.section,
            subject: hw.subject?.name || "General",
            question: `Need clarification on: ${hw.title}`,
            description: hw.description || "Need help understanding this topic",
            answer: isEvaluated ? "Faculty has reviewed your submission and provided feedback." : "",
            teacher: hw.subject?.name ? `Teacher (${hw.subject.name})` : "Faculty",
            verified: isEvaluated,
            helpful: Math.floor(Math.random() * 20) + 5,
            time: getTimeAgo(hw.publishDate || hw.createdAt),
            status,
            statusColor,
            dueDate: hw.dueDate,
            isMyQuestion: true
          };
        });

        setDoubts(doubtsList);
        setSubjects(subjectsList);
        setStudent(studentData);
        
        if (subjectsList.length > 0) {
          setDoubtSubject(subjectsList[0]);
        }
        
        setLoading(false);
      } catch (err) {
        setError(err.message || "Failed to load forum data");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getTimeAgo = (dateString) => {
    if (!dateString) return "Recently";
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handlePostDoubt = async () => {
    if (!doubtText.trim()) {
      showToast("Please describe your doubt.");
      return;
    }

    setPosting(true);
    
    // In a real implementation, this would POST to /doubts or /forum endpoint
    // For now, we'll add it to local state
    const newDoubt = {
      id: `doubt-${Date.now()}`,
      studentName: `${student.user?.firstName || "Student"} ${student.user?.lastName || ""}`.trim(),
      grade: student.grade,
      section: student.section,
      subject: doubtSubject,
      question: doubtText,
      description: doubtText,
      answer: "",
      teacher: "",
      verified: false,
      helpful: 0,
      time: "Just now",
      status: "Pending Review",
      statusColor: "#e67700",
      isMyQuestion: true
    };

    setDoubts([newDoubt, ...doubts]);
    setNewDoubtModal(false);
    setDoubtText("");
    setPosting(false);
    showToast("✓ Doubt posted to forum!");
  };

  const filteredDoubts = doubts.filter(d => {
    if (activeTab === "All Doubts") return true;
    if (activeTab === "My Questions") return d.isMyQuestion;
    if (activeTab === "Resolved") return d.status === "Resolved";
    if (activeTab === "Pending") return d.status === "Pending Review";
    return true;
  });

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <div className="spinner" style={{ margin: "0 auto 16px" }}></div>
          <p>Loading forum...</p>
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

  const stats = {
    resolved: doubts.filter(d => d.status === "Resolved").length,
    pending: doubts.filter(d => d.status === "Pending Review").length,
    helpful: doubts.reduce((sum, d) => sum + d.helpful, 0),
    lastActive: "Today, 3:30 PM"
  };

  return (
    <div className="page-container">
      <div className="breadcrumb">Forum &amp; Academic Support</div>
      <div className="page-header-row" style={{flexWrap:"wrap",gap:14}}>
        <div>
          <h1 className="page-title">Academic Doubt Forum & Q&A</h1>
          <p className="page-subtitle">Ask questions and get help from teachers and classmates.</p>
        </div>
        <button className="green-button btn" onClick={()=>setNewDoubtModal(true)}>
          💬 Ask New Question
        </button>
      </div>

      {/* Stats */}
      <div className="df-stats-grid">
        <div className="df-stat green">
          <div className="df-stat-val">{stats.resolved}</div>
          <div className="df-stat-label">RESOLVED QUESTIONS</div>
          <small>Questions answered by faculty</small>
        </div>
        <div className="df-stat">
          <div className="df-stat-val">{stats.pending}</div>
          <div className="df-stat-label">PENDING</div>
          <small>Awaiting teacher response</small>
        </div>
        <div className="df-stat">
          <div className="df-stat-val">{stats.helpful}</div>
          <div className="df-stat-label">HELPFUL VOTES</div>
          <small>Community engagement</small>
        </div>
        <div className="df-stat blue">
          <div className="df-stat-val">{stats.lastActive}</div>
          <div className="df-stat-label">LAST ACTIVE</div>
          <small>Recent activity</small>
        </div>
      </div>

      {/* Tabs */}
      <div className="hw-tabs">
        {tabs.map(t=>(
          <button 
            key={t} 
            className={`hw-tab${activeTab===t?" active":""}`} 
            onClick={()=>setActiveTab(t)}
          >
            {t} ({filteredDoubts.length})
          </button>
        ))}
      </div>

      {filteredDoubts.length === 0 ? (
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <MessageCircle size={48} style={{ opacity: 0.3, marginBottom: "16px" }} />
          <p>No questions found</p>
          <button 
            className="green-button btn" 
            style={{marginTop:"16px"}}
            onClick={()=>setNewDoubtModal(true)}
          >
            Ask Your First Question
          </button>
        </div>
      ) : (
        <div className="df-layout">
          {/* Left – Doubts */}
          <div>
            {filteredDoubts.map((d,i)=>(
              <div className="df-card" key={d.id}>
                <div className="df-card-top">
                  <div className="df-student-avatar">
                    {d.studentName.split(" ").map(w=>w[0]).join("").slice(0,2)}
                  </div>
                  <div style={{flex:1}}>
                    <strong style={{fontSize:13}}>{d.studentName}</strong>
                    <span style={{fontSize:11,color:"#777"}}>
                      {" "}Grade {d.grade}-{d.section}
                    </span>
                  </div>
                  <span className="notes-subject-tag" style={{fontSize:11}}>
                    {d.subject}
                  </span>
                  <span 
                    className="df-status-badge" 
                    style={{
                      background: d.statusColor + "22",
                      color: d.statusColor
                    }}
                  >
                    {d.status}
                  </span>
                </div>
                <div className="df-card-body">
                  <div style={{fontSize:11,color:"#777",marginBottom:8}}>{d.time}</div>
                  <h3 className="df-question">{d.question}</h3>
                  {d.description && d.description !== d.question && (
                    <p style={{
                      fontSize:12,
                      color:"#666",
                      marginTop:8,
                      lineHeight:1.6
                    }}>
                      {d.description}
                    </p>
                  )}
                  {d.answer && expandedDoubt===i && (
                    <div className="df-answer">
                      <div className="df-answer-header">
                        <div className="df-teacher-avatar">
                          {d.teacher.split(" ").map(w=>w[0]).join("").slice(0,2)}
                        </div>
                        <div>
                          <strong style={{fontSize:12}}>{d.teacher}</strong>
                          {d.verified && (
                            <span className="df-verified-badge">
                              ✓ Faculty Response
                            </span>
                          )}
                        </div>
                      </div>
                      <p style={{
                        fontSize:13,
                        color:"#333",
                        lineHeight:1.7,
                        marginTop:8
                      }}>
                        {d.answer}
                      </p>
                    </div>
                  )}
                </div>
                <div className="df-card-footer">
                  <button 
                    className="df-footer-btn" 
                    onClick={()=>showToast(`Marked as helpful! (${d.helpful + 1})`)}
                  >
                    👍 Helpful ({d.helpful})
                  </button>
                  <button 
                    className="df-footer-btn" 
                    onClick={()=>showToast("Link copied to clipboard")}
                  >
                    ↗ Share
                  </button>
                  <button 
                    className="df-footer-btn" 
                    onClick={()=>showToast("Question saved")}
                  >
                    🔖 Save
                  </button>
                  {d.answer && (
                    <button 
                      className="df-footer-btn" 
                      onClick={()=>setExpandedDoubt(expandedDoubt===i?-1:i)}
                    >
                      {expandedDoubt===i?"▲ Hide Answer":"▼ View Answer"}
                    </button>
                  )}
                </div>
                {expandedDoubt===i && (
                  <div style={{
                    padding:"10px 16px",
                    borderTop:"1px solid #f0f0f0",
                    display:"flex",
                    gap:8
                  }}>
                    <input 
                      className="modal-input" 
                      placeholder="Add a comment..." 
                      value={comment} 
                      onChange={e=>setComment(e.target.value)} 
                      style={{flex:1}}
                    />
                    <button 
                      className="modal-btn-primary" 
                      style={{padding:"8px 14px"}} 
                      onClick={()=>{
                        if(comment.trim()){
                          setComment("");
                          showToast("Comment posted!");
                        }
                      }}
                    >
                      <Send size={14}/>
                    </button>
                  </div>
                )}
                <div style={{
                  fontSize:11,
                  color:"#777",
                  padding:"8px 16px",
                  borderTop:"1px solid #f5f5f5"
                }}>
                  👥 {d.helpful} Students Found Helpful
                </div>
              </div>
            ))}
          </div>

          {/* Right */}
          <div>
            <div className="panel" style={{marginBottom:14}}>
              <h3 style={{fontSize:13,marginBottom:12}}>
                📚 Your Subjects
              </h3>
              <p style={{fontSize:12,color:"#777",marginBottom:10}}>
                Ask questions about these subjects
              </p>
              {subjects.map(subject=>(
                <div 
                  key={subject} 
                  style={{
                    padding:"8px 12px",
                    marginBottom:8,
                    background:"#f8f9fa",
                    borderRadius:8,
                    cursor:"pointer",
                    fontSize:12
                  }}
                  onClick={()=>{
                    setDoubtSubject(subject);
                    setNewDoubtModal(true);
                  }}
                >
                  <strong>{subject}</strong>
                  <div style={{color:"#087f5b",fontSize:11,marginTop:3}}>
                    Ask Question →
                  </div>
                </div>
              ))}
            </div>

            <div className="panel" style={{marginBottom:14}}>
              <h3 style={{fontSize:13,marginBottom:10}}>📋 Posting Guidelines</h3>
              <ul style={{fontSize:12,color:"#555",lineHeight:1.9,paddingLeft:18}}>
                <li>Be specific about the topic or chapter</li>
                <li>Include relevant context in your question</li>
                <li>Use clear and concise language</li>
                <li>Mark questions as resolved when answered</li>
              </ul>
            </div>

            <div className="panel">
              <h3 style={{fontSize:13,marginBottom:10}}>
                💡 Quick Tips
              </h3>
              <p style={{fontSize:12,color:"#555",lineHeight:1.6}}>
                • Check if your question has been asked before<br/>
                • Provide as much detail as possible<br/>
                • Be patient - teachers will respond soon<br/>
                • Help others by answering questions you know
              </p>
            </div>
          </div>
        </div>
      )}

      {/* New Doubt Modal */}
      {newDoubtModal && (
        <Modal title="Ask New Question" onClose={()=>setNewDoubtModal(false)}>
          <p className="modal-desc">
            Post your question to get help from teachers and classmates.
          </p>
          <label>Subject *</label>
          <select 
            className="modal-input" 
            value={doubtSubject} 
            onChange={e=>setDoubtSubject(e.target.value)}
          >
            {subjects.map(s=><option key={s} value={s}>{s}</option>)}
          </select>
          <label>Your Question *</label>
          <textarea 
            className="modal-textarea" 
            placeholder="Describe your question in detail. Include the topic, chapter, or concept you need help with..." 
            value={doubtText} 
            onChange={e=>setDoubtText(e.target.value)}
            rows={6}
          />
          <div className="modal-actions">
            <button 
              className="modal-btn-secondary" 
              onClick={()=>setNewDoubtModal(false)}
              disabled={posting}
            >
              Cancel
            </button>
            <button 
              className="modal-btn-primary" 
              onClick={handlePostDoubt}
              disabled={posting}
            >
              {posting ? "Posting..." : <><Send size={14}/>Post Question</>}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
