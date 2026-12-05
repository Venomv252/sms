import React, { useState, useEffect } from "react";
import { BookOpen, AlertCircle, CheckCircle2, Clock, TrendingUp } from "lucide-react";
import { apiGet } from "../api.js";
import { getGradeFromPercentage } from "../hooks/useDashboard.js";

export default function Syllabus({ showToast }) {
  const [activeSubject, setActiveSubject] = useState("All");
  const [subjects, setSubjects] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    completedUnits: 0,
    totalUnits: 0,
    upcomingTests: 0,
    practicalLabs: 0,
    totalLabs: 0,
    readinessScore: 0
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch necessary data
        const [schedulesRes, resultsRes, homeworkRes, studentRes] = await Promise.all([
          apiGet("/schedules"),
          apiGet("/results"),
          apiGet("/homework"),
          apiGet("/students/me")
        ]);

        const schedules = schedulesRes.data || schedulesRes;
        const results = resultsRes.data || resultsRes;
        const homework = homeworkRes.data || homeworkRes;
        const studentData = studentRes.data || studentRes;

        // Build subject list from schedules
        const subjectMap = new Map();
        let totalCompleted = 0;
        let totalUnits = 0;
        let practicalCount = 0;
        let totalPracticals = 0;

        schedules.forEach((schedule) => {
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

            // Get homework for this subject
            const subjectHomework = homework.filter(hw => 
              hw.subject?.id === subject.id || hw.subject?.name === subject.name
            );

            // Estimate units (each subject has ~6 units, homework represents completed units)
            const estimatedUnits = 6;
            const completedUnits = Math.min(subjectHomework.filter(hw => 
              hw.submissions && hw.submissions.length > 0
            ).length, estimatedUnits);
            
            totalUnits += estimatedUnits;
            totalCompleted += completedUnits;

            // Estimate practical labs (20% of homework is practical)
            const practicals = Math.floor(subjectHomework.length * 0.2);
            const completedPracticals = Math.floor(completedUnits * 0.2);
            totalPracticals += practicals;
            practicalCount += completedPracticals;

            subjectMap.set(subject.id, {
              id: subject.id,
              name: subject.name,
              code: subject.code,
              teacher: teacherName,
              score: parseFloat(avgScore) || 0,
              completedUnits,
              totalUnits: estimatedUnits,
              progress: ((completedUnits / estimatedUnits) * 100).toFixed(0),
              homework: subjectHomework,
              results: subjectResults,
              grade: getGradeFromPercentage(avgScore)
            });
          }
        });

        const subjectsList = Array.from(subjectMap.values());

        // Calculate overall stats
        const completionPercentage = totalUnits > 0 
          ? ((totalCompleted / totalUnits) * 100).toFixed(0) 
          : 0;

        // Calculate readiness score based on completion and performance
        const avgPerformance = subjectsList.reduce((sum, s) => sum + s.score, 0) / (subjectsList.length || 1);
        const readinessScore = ((parseFloat(completionPercentage) * 0.6) + (avgPerformance * 0.4)).toFixed(0);

        setStats({
          completedUnits: totalCompleted,
          totalUnits,
          upcomingTests: homework.filter(hw => !hw.submissions || hw.submissions.length === 0).length,
          practicalLabs: practicalCount,
          totalLabs: totalPracticals,
          readinessScore: parseInt(readinessScore)
        });

        setSubjects(subjectsList);
        setStudent(studentData);
        
        // Set first subject as active
        if (subjectsList.length > 0 && activeSubject === "All") {
          setActiveSubject(subjectsList[0].name);
        }
        
        setLoading(false);
      } catch (err) {
        setError(err.message || "Failed to load syllabus data");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const currentSubject = subjects.find(s => s.name === activeSubject) || subjects[0] || null;

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <div className="spinner" style={{ margin: "0 auto 16px" }}></div>
          <p>Loading syllabus data...</p>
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
        <div className="breadcrumb">● ACADEMIC YEAR 2024–25</div>
        <h1 className="page-title">Syllabus & Curriculum</h1>
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <BookOpen size={48} style={{ opacity: 0.3, marginBottom: "16px" }} />
          <p>No subjects found</p>
        </div>
      </div>
    );
  }

  const gradeSection = student 
    ? `Grade ${student.grade}-${student.section}` 
    : "Your Class";

  const completionPercentage = stats.totalUnits > 0 
    ? ((stats.completedUnits / stats.totalUnits) * 100).toFixed(1) 
    : 0;

  const labPercentage = stats.totalLabs > 0 
    ? ((stats.practicalLabs / stats.totalLabs) * 100).toFixed(1) 
    : 0;

  return (
    <div className="page-container">
      <div className="breadcrumb">● ACADEMIC YEAR 2024–25 • TERM II</div>
      <div className="page-header-row" style={{flexWrap:"wrap",gap:14}}>
        <div>
          <h1 className="page-title">Syllabus & Curriculum Completion</h1>
          <p className="page-subtitle">Real-time tracking of {gradeSection} syllabus, completed chapters, and progress overview.</p>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <select className="hw-select" value={`Term II (Current)`} onChange={()=>showToast("Term selection updated")}>
            <option>Term II (Current)</option>
            <option>Term I (Completed)</option>
          </select>
          <button className="green-button btn" onClick={()=>showToast("Downloading Curriculum PDF...")}>⬇ Download Full Curriculum PDF</button>
        </div>
      </div>

      {/* Stats */}
      <div className="syl-stats-grid">
        <div className="syl-stat green">
          <div className="syl-stat-icon">✓</div>
          <div><strong>{stats.completedUnits}</strong><small>/ {stats.totalUnits} Units</small></div>
          <span>COMPLETED UNITS</span>
          <small>{completionPercentage}% On-Track</small>
          <div className="progress" style={{marginTop:8}}><div style={{width:`${completionPercentage}%`}}></div></div>
        </div>
        <div className="syl-stat">
          <div className="syl-stat-icon">📋</div>
          <div><strong>{stats.upcomingTests}</strong></div>
          <span>PENDING ASSIGNMENTS</span>
          <small>Upcoming assessments</small>
        </div>
        <div className="syl-stat">
          <div className="syl-stat-icon">🧪</div>
          <div><strong>{stats.practicalLabs}</strong><small>/ {stats.totalLabs}</small></div>
          <span>PRACTICAL & LABS</span>
          <small>{labPercentage}% Completed</small>
        </div>
        <div className="syl-stat blue">
          <div className="syl-stat-icon">📊</div>
          <div><strong>{stats.readinessScore}</strong><small>/ 100</small></div>
          <span>READINESS SCORE</span>
          <small>{stats.readinessScore >= 80 ? "High" : stats.readinessScore >= 60 ? "Medium" : "Needs Focus"} Readiness</small>
        </div>
      </div>

      {/* Subject Filter */}
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:18}}>
        {subjects.map(s=>(
          <button 
            key={s.id} 
            className={`filter-chip${activeSubject===s.name?" active":""}`} 
            onClick={()=>setActiveSubject(s.name)}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="syl-layout">
        {/* Left Column */}
        <div>
          {currentSubject && (
            <div className="panel" style={{marginBottom:18}}>
              <div className="panel-heading compact">
                <div>
                  <h2>{currentSubject.name} <span style={{fontSize:13,color:"#777",fontWeight:400}}>{currentSubject.code}</span></h2>
                  <p>Faculty Lead: <strong>{currentSubject.teacher}</strong></p>
                </div>
                <div style={{textAlign:"right"}}>
                  <strong style={{color:"var(--green)"}}>{currentSubject.completedUnits} of {currentSubject.totalUnits} Units</strong>
                  <div style={{fontSize:11,color:"#777"}}>Progress: {currentSubject.progress}%</div>
                </div>
              </div>
              <div style={{marginTop:16}}>
                <strong style={{fontSize:12,color:"#777"}}>HOMEWORK & ASSIGNMENTS</strong>
                <div style={{fontSize:11,color:"#777",float:"right"}}>
                  {currentSubject.homework.length} Total Assignments
                </div>
              </div>
              <div style={{marginTop:12}}>
                {currentSubject.homework.length > 0 ? (
                  currentSubject.homework.map((hw, i) => {
                    const hasSubmission = hw.submissions && hw.submissions.length > 0;
                    const submission = hasSubmission ? hw.submissions[0] : null;
                    const isEvaluated = submission && submission.marksObtained !== null && submission.marksObtained !== undefined;
                    const isOverdue = !hasSubmission && new Date(hw.dueDate) < new Date();
                    
                    let status = "Upcoming";
                    let statusColor = "grey";
                    let statusIcon = "○";
                    
                    if (isEvaluated) {
                      status = "Evaluated";
                      statusColor = "blue";
                      statusIcon = "✓";
                    } else if (hasSubmission) {
                      status = "Submitted";
                      statusColor = "green";
                      statusIcon = "◉";
                    } else if (isOverdue) {
                      status = "Overdue";
                      statusColor = "red";
                      statusIcon = "!";
                    }

                    return (
                      <div key={hw.id} className="syl-unit-card">
                        <div className="syl-unit-header">
                          <span className={`syl-status-icon ${statusColor}`}>
                            {statusIcon}
                          </span>
                          <div style={{flex:1}}>
                            <strong style={{fontSize:13}}>{hw.title}</strong>
                            <span className={`syl-status-badge ${statusColor}`}>{status}</span>
                          </div>
                          {isEvaluated && (
                            <div style={{textAlign:"right",fontSize:12,color:"#087f5b",fontWeight:600}}>
                              {submission.marksObtained}/{hw.totalMarks}
                            </div>
                          )}
                        </div>
                        <div className="syl-unit-body">
                          <p style={{fontSize:12,color:"#555",lineHeight:1.5,marginBottom:8}}>
                            {hw.description || "Assignment details"}
                          </p>
                          <div style={{fontSize:11,color:"#777"}}>
                            Due: {new Date(hw.dueDate).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{padding:"20px",textAlign:"center",color:"#999",fontSize:"13px"}}>
                    No assignments available for this subject
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Cross-Subject Progress Matrix */}
          <div className="panel">
            <h2 style={{fontSize:15,marginBottom:14}}>Cross-Subject Progress Matrix</h2>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(200px, 1fr))",gap:12}}>
              {subjects.map(s => (
                <div 
                  key={s.id} 
                  style={{
                    background:"#f8f8ff",
                    borderRadius:10,
                    padding:12,
                    cursor:"pointer",
                    border: activeSubject === s.name ? "2px solid var(--green)" : "none"
                  }}
                  onClick={() => setActiveSubject(s.name)}
                >
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                    <span style={{fontSize:12,color:"#777"}}>{s.code}</span>
                    <strong style={{color:"var(--green)"}}>{s.progress}%</strong>
                  </div>
                  <strong style={{fontSize:13}}>{s.name}</strong>
                  <p style={{fontSize:11,color:"#777",marginTop:3}}>{s.teacher}</p>
                  <div className="progress" style={{marginTop:8}}>
                    <div style={{width:`${s.progress}%`}}></div>
                  </div>
                  <p style={{fontSize:10,color:"#555",marginTop:4}}>
                    {s.completedUnits}/{s.totalUnits} units • Score: {s.score > 0 ? `${s.score}%` : "N/A"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div>
          {currentSubject && (
            <>
              <div className="panel" style={{marginBottom:14}}>
                <div className="panel-heading compact">
                  <div>
                    <h2>Performance Summary</h2>
                    <p>{currentSubject.name}</p>
                  </div>
                </div>
                <table className="report-table" style={{marginTop:12}}>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>Value</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Average Score</td>
                      <td><strong>{currentSubject.score > 0 ? `${currentSubject.score}%` : "N/A"}</strong></td>
                      <td>
                        <span style={{color: currentSubject.score >= 85 ? "#087f5b" : currentSubject.score >= 70 ? "#e67700" : "#999",fontSize:18}}>●</span>
                      </td>
                    </tr>
                    <tr>
                      <td>Grade</td>
                      <td><strong>{currentSubject.score > 0 ? currentSubject.grade : "N/A"}</strong></td>
                      <td>
                        <span style={{color: currentSubject.score >= 90 ? "#087f5b" : "#e67700",fontSize:18}}>●</span>
                      </td>
                    </tr>
                    <tr>
                      <td>Completed Units</td>
                      <td><strong>{currentSubject.completedUnits}/{currentSubject.totalUnits}</strong></td>
                      <td>
                        <span style={{color: currentSubject.completedUnits >= currentSubject.totalUnits * 0.7 ? "#087f5b" : "#e67700",fontSize:18}}>●</span>
                      </td>
                    </tr>
                    <tr>
                      <td>Assessments</td>
                      <td><strong>{currentSubject.results.length}</strong></td>
                      <td>
                        <span style={{color:"#087f5b",fontSize:18}}>●</span>
                      </td>
                    </tr>
                    <tr>
                      <td>Assignments</td>
                      <td><strong>{currentSubject.homework.length}</strong></td>
                      <td>
                        <span style={{color:"#1971c2",fontSize:18}}>●</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="panel" style={{marginBottom:14}}>
                <h3 style={{fontSize:13,marginBottom:12}}>📊 Recent Assessments</h3>
                {currentSubject.results.length > 0 ? (
                  currentSubject.results.slice(0, 5).map((result, i) => {
                    const obtained = result.marksObtained !== undefined 
                      ? result.marksObtained 
                      : (result.theoryMarks || 0) + (result.internalMarks || 0);
                    const percentage = ((obtained / result.totalMarks) * 100).toFixed(1);
                    const grade = getGradeFromPercentage(percentage);
                    
                    return (
                      <div key={result.id || i} style={{marginBottom:12,padding:"10px 0",borderBottom:"1px solid #eee"}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                          <strong style={{fontSize:12}}>
                            {result.exam?.name || `Assessment ${i + 1}`}
                          </strong>
                          <span style={{fontSize:12,color:"var(--green)",fontWeight:600}}>
                            {obtained}/{result.totalMarks} ({percentage}%)
                          </span>
                        </div>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                          <span style={{fontSize:11,color:"#777"}}>
                            {new Date(result.examDate || result.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </span>
                          <span className="grade-chip" style={{fontSize:10}}>{grade}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p style={{fontSize:12,color:"#999",textAlign:"center",padding:"20px 0"}}>
                    No assessments recorded yet
                  </p>
                )}
              </div>
            </>
          )}

          <div className="panel">
            <h3 style={{fontSize:13,marginBottom:12}}>📅 Academic Milestones <span style={{color:"#777",fontWeight:400,fontSize:11}}>AY 2024-25</span></h3>
            {[
              {date:"Current Term",title:"Term II In Progress",text:"Ongoing classes and regular assessments.",dot:"green"},
              {date:"Target: March 2025",title:"Term II Completion",text:"Final assessments and term wrap-up.",dot:"orange"},
              {date:"April 2025",title:"Final Examinations",text:"Board exams and comprehensive assessments.",dot:"blue"},
            ].map((m,i)=>(
              <div key={i} style={{display:"flex",gap:12,marginBottom:12}}>
                <div style={{
                  width:12,
                  height:12,
                  borderRadius:"50%",
                  background:m.dot==="green"?"var(--green)":m.dot==="orange"?"#e67700":"#1971c2",
                  flexShrink:0,
                  marginTop:4
                }}></div>
                <div>
                  <strong style={{fontSize:12}}>{m.date}</strong><br/>
                  <span style={{fontSize:12,fontWeight:600,color:"#333"}}>{m.title}</span>
                  <p style={{fontSize:11,color:"#777",marginTop:2}}>{m.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
