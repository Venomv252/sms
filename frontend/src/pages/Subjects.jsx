import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, User, TrendingUp, AlertCircle } from "lucide-react";
import { apiGet } from "../api.js";
import { getSubjectPerformance, getGradeFromPercentage } from "../hooks/useDashboard.js";

// Subject colors for visual distinction
const SUBJECT_COLORS = [
  "#087f5b", "#20a77a", "#495057", "#7048e8", 
  "#c2255c", "#e67700", "#1971c2", "#099268"
];

export default function Subjects({ showToast }) {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch schedules and results to build subject list
        const [schedulesRes, resultsRes, studentRes] = await Promise.all([
          apiGet("/schedules"),
          apiGet("/results"),
          apiGet("/students/me")
        ]);

        const schedules = schedulesRes.data || schedulesRes;
        const results = resultsRes.data || resultsRes;
        const studentData = studentRes.data || studentRes;

        // Build unique subject list from schedules
        const subjectMap = new Map();
        
        schedules.forEach((schedule, index) => {
          const subject = schedule.class?.subject;
          const teacher = schedule.class?.teacher;
          
          if (subject && !subjectMap.has(subject.id)) {
            // Get performance data for this subject
            const subjectResults = results.filter(r => 
              r.subject?.id === subject.id || r.exam?.class?.subject?.id === subject.id
            );
            
            let avgScore = 0;
            if (subjectResults.length > 0) {
              const totalPercentage = subjectResults.reduce((sum, result) => {
                const obtained = result.marksObtained !== undefined 
                  ? result.marksObtained 
                  : (result.theoryMarks || 0) + (result.internalMarks || 0);
                return sum + ((obtained / result.totalMarks) * 100);
              }, 0);
              avgScore = (totalPercentage / subjectResults.length).toFixed(1);
            }

            const teacherName = teacher?.user?.firstName && teacher?.user?.lastName
              ? `${teacher.user.firstName} ${teacher.user.lastName}`
              : teacher?.user?.firstName || "Teacher";

            subjectMap.set(subject.id, {
              id: subject.id,
              name: subject.name,
              code: subject.code,
              short: subject.code?.substring(0, 2).toUpperCase() || subject.name.substring(0, 2).toUpperCase(),
              teacher: teacherName,
              score: parseFloat(avgScore) || 0,
              syllabus: 85, // Placeholder - would need backend support
              color: SUBJECT_COLORS[index % SUBJECT_COLORS.length],
              grade: schedule.class?.grade,
              section: schedule.class?.section,
              resultsCount: subjectResults.length
            });
          }
        });

        setSubjects(Array.from(subjectMap.values()));
        setStudent(studentData);
        setLoading(false);
      } catch (err) {
        setError(err.message || "Failed to load subjects");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <div className="spinner" style={{ margin: "0 auto 16px" }}></div>
          <p>Loading subjects...</p>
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

  if (subjects.length === 0) {
    return (
      <div className="page-container">
        <div className="breadcrumb">Academics &nbsp;›&nbsp; Subjects</div>
        <h1 className="page-title">My Subjects</h1>
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <BookOpen size={48} style={{ opacity: 0.3, marginBottom: "16px" }} />
          <p>No subjects enrolled yet</p>
        </div>
      </div>
    );
  }

  const gradeSection = student 
    ? `Grade ${student.grade}-${student.section}` 
    : "Your Subjects";

  return (
    <div className="page-container">
      <div className="breadcrumb">Academics &nbsp;›&nbsp; Subjects</div>
      <div className="page-header-row" style={{flexWrap:"wrap",gap:14}}>
        <div>
          <h1 className="page-title">My Subjects</h1>
          <p className="page-subtitle">All enrolled subjects for {gradeSection} • CBSE Board • AY 2024–25</p>
        </div>
        <button className="green-button btn" onClick={()=>showToast("Subject guide download starting...")}>
          ⬇ Download Subject Guide
        </button>
      </div>

      <div className="subjects-grid">
        {subjects.map(s => {
          const grade = getGradeFromPercentage(s.score);
          
          return (
            <div 
              className="subject-card" 
              key={s.id} 
              onClick={()=>setSelected(s)} 
              style={{cursor:"pointer",borderTop:`4px solid ${s.color}`}}
            >
              <div style={{display:"flex",gap:12,alignItems:"center",marginBottom:12}}>
                <div style={{
                  background:s.color,
                  width:42,
                  height:42,
                  borderRadius:"50%",
                  display:"grid",
                  placeItems:"center",
                  color:"#fff",
                  fontSize:14,
                  fontWeight:800
                }}>
                  {s.short}
                </div>
                <div>
                  <h3 style={{fontSize:15}}>{s.name}</h3>
                  <p style={{fontSize:12,color:"#777"}}>
                    <User size={12} style={{verticalAlign:"middle",marginRight:4}} />
                    {s.teacher}
                  </p>
                </div>
              </div>

              <div className="progress" style={{marginBottom:8}}>
                <div style={{width:`${s.syllabus}%`,background:s.color}}></div>
              </div>

              <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#777"}}>
                <span>Syllabus: {s.syllabus}%</span>
                <span style={{color:s.color,fontWeight:700}}>
                  {s.score > 0 ? `${s.score}%` : "No scores yet"} &nbsp;
                  {s.score > 0 && (
                    <span className="grade-chip" style={{fontSize:10}}>{grade}</span>
                  )}
                </span>
              </div>

              <div style={{marginTop:8,display:"flex",gap:8}}>
                <button 
                  className="hw-clarify-btn" 
                  style={{flex:1,fontSize:11}} 
                  onClick={e=>{e.stopPropagation();navigate("/notes");}}
                >
                  📚 Notes
                </button>
                <button 
                  className="hw-clarify-btn" 
                  style={{flex:1,fontSize:11}} 
                  onClick={e=>{e.stopPropagation();navigate("/homework");}}
                >
                  📋 Homework
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subject Detail Modal */}
      {selected && (
        <div className="modal-overlay" onClick={()=>setSelected(null)}>
          <div className="modal-box" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <h2>{selected.name}</h2>
              <button className="modal-close" onClick={()=>setSelected(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p>
                <strong>Subject Code:</strong> {selected.code}
              </p>
              <p style={{marginTop:8}}>
                <strong>Teacher:</strong> {selected.teacher}
              </p>
              <p style={{marginTop:8}}>
                <strong>Class:</strong> Grade {selected.grade}, Section {selected.section}
              </p>
              {selected.score > 0 && (
                <>
                  <p style={{marginTop:8}}>
                    <strong>Average Score:</strong> {selected.score}% ({getGradeFromPercentage(selected.score)})
                  </p>
                  <p style={{marginTop:8,fontSize:12,color:"#777"}}>
                    Based on {selected.resultsCount} assessment{selected.resultsCount !== 1 ? 's' : ''}
                  </p>
                </>
              )}
              <p style={{marginTop:12}}>
                <strong>Syllabus Progress:</strong> {selected.syllabus}%
              </p>
              <div className="progress" style={{margin:"10px 0"}}>
                <div style={{width:`${selected.syllabus}%`,background:selected.color}}></div>
              </div>
              <div className="modal-actions">
                <button className="modal-btn-secondary" onClick={()=>setSelected(null)}>
                  Close
                </button>
                <button 
                  className="modal-btn-primary" 
                  onClick={()=>{setSelected(null);navigate("/syllabus");}}
                >
                  View Syllabus
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
