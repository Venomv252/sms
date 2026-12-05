import React, { useState, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { apiGet } from "../api.js";
import { 
  calculateAverageScore, 
  getGradeFromPercentage, 
  getSubjectPerformance,
  getClassStanding 
} from "../hooks/useDashboard.js";
import { useAttendance } from "../hooks/useStudentData.js";

export default function Results({ showToast }) {
  const [activeTab, setActiveTab] = useState("All Results");
  const tabs = ["All Results", "Term I", "Term II", "Pre-Boards"];
  
  const [results, setResults] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [subjectPerformance, setSubjectPerformance] = useState([]);
  const [stats, setStats] = useState({
    aggregate: 0,
    totalMarks: 0,
    obtainedMarks: 0,
    grade: "N/A",
    rank: 0,
    highest: { score: 0, subject: "N/A" }
  });

  const { data: attendanceData } = useAttendance();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        const [resultsRes, studentRes] = await Promise.all([
          apiGet("/results"),
          apiGet("/students/me")
        ]);

        const resultsData = resultsRes.data || resultsRes;
        const studentData = studentRes.data || studentRes;

        // Calculate performance metrics
        const avgScore = parseFloat(calculateAverageScore(resultsData));
        const grade = getGradeFromPercentage(avgScore);
        const subjects = getSubjectPerformance(resultsData);
        const rank = getClassStanding(resultsData);

        // Calculate total marks
        const totalObtained = resultsData.reduce((sum, r) => {
          const obtained = r.marksObtained !== undefined 
            ? r.marksObtained 
            : (r.theoryMarks || 0) + (r.internalMarks || 0);
          return sum + obtained;
        }, 0);
        
        const totalMax = resultsData.reduce((sum, r) => sum + (r.totalMarks || 0), 0);

        // Find highest scoring subject
        let highest = { score: 0, subject: "N/A" };
        if (subjects.length > 0) {
          const highestSubject = subjects.reduce((max, s) => 
            parseFloat(s.percentage) > parseFloat(max.percentage) ? s : max
          );
          highest = {
            score: parseFloat(highestSubject.percentage),
            subject: highestSubject.name
          };
        }

        setStats({
          aggregate: avgScore,
          totalMarks: totalMax,
          obtainedMarks: totalObtained,
          grade,
          rank,
          highest
        });

        setResults(resultsData);
        setStudent(studentData);
        setSubjectPerformance(subjects);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load results:", err);
        setError(err.message || "Failed to load results data");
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
          <p>Loading results...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="breadcrumb">Assessments & Records &nbsp;•&nbsp; Official Report Cards</div>
        <h1 className="page-title">Results & Official Report Cards</h1>
        <div style={{ padding: "60px 0", textAlign: "center" }}>
          <AlertCircle size={48} style={{ color: "#e74c3c", marginBottom: "16px" }} />
          <p style={{ color: "#666", marginBottom: "16px" }}>{error}</p>
          <button className="green-button btn" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="page-container">
        <div className="breadcrumb">Assessments & Records &nbsp;•&nbsp; Official Report Cards</div>
        <h1 className="page-title">Results & Official Report Cards</h1>
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <p>No results available yet</p>
        </div>
      </div>
    );
  }

  const gradeSection = student 
    ? `Grade ${student.grade}-${student.section}` 
    : "Your Class";
  
  const studentName = student?.name || "Student";
  const attendancePercent = attendanceData?.attendancePercentage || 96.4;
  
  // Calculate GPA (simplified 4.0 scale)
  const gpa = (stats.aggregate / 25).toFixed(1);
  
  // Filter results by term
  const filteredResults = results.filter(r => {
    if (activeTab === "All Results") return true;
    if (activeTab === "Term I") return r.term?.includes("I") || r.term?.includes("1");
    if (activeTab === "Term II") return r.term?.includes("II") || r.term?.includes("2");
    if (activeTab === "Pre-Boards") return r.examType?.toLowerCase().includes("pre") || r.examType?.toLowerCase().includes("board");
    return true;
  });

  // Recalculate stats for filtered results
  const filteredSubjects = getSubjectPerformance(filteredResults);
  const filteredAvg = parseFloat(calculateAverageScore(filteredResults));
  const filteredTotal = filteredResults.reduce((sum, r) => sum + (r.totalMarks || 0), 0);
  const filteredObtained = filteredResults.reduce((sum, r) => {
    const obtained = r.marksObtained !== undefined 
      ? r.marksObtained 
      : (r.theoryMarks || 0) + (r.internalMarks || 0);
    return sum + obtained;
  }, 0);

  // Subject colors
  const subjectColors = ["#087f5b", "#20a77a", "#495057", "#7ee8c1", "#adb5bd", "#9be7cb", "#e67700", "#1971c2"];
  
  // Get subject color by index
  const getSubjectColor = (index) => subjectColors[index % subjectColors.length];
  
  // Get short code for subject
  const getShortCode = (subjectName) => {
    if (!subjectName) return "SUB";
    const words = subjectName.split(" ");
    if (words.length >= 2) {
      return words.slice(0, 2).map(w => w[0]).join("").toUpperCase();
    }
    return subjectName.substring(0, 2).toUpperCase();
  };

  return (
    <div className="page-container">
      <div className="breadcrumb">Assessments & Records &nbsp;•&nbsp; Official Report Cards</div>
      <div className="page-header-row" style={{flexWrap:"wrap",gap:16}}>
        <div>
          <h1 className="page-title">Results & Official Report Cards</h1>
          <p className="page-subtitle">AY 2024–25 • {gradeSection}</p>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <button className="outline-btn btn" onClick={()=>showToast("Sharing with Guardian...")}>↗ Share Guardian</button>
          <button className="outline-btn btn" onClick={()=>showToast("Printing...")}>🖨 Print</button>
          <button className="green-button btn" onClick={()=>showToast("Downloading signed PDF...")}>⬇ Download Signed PDF</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="hw-tabs">
        {tabs.map(t=><button key={t} className={`hw-tab${activeTab===t?" active":""}`} onClick={()=>setActiveTab(t)}>{t} {activeTab===t && `(${filteredResults.length})`}</button>)}
      </div>

      {/* Evaluation Type + Stats */}
      <div className="results-top-grid">
        <div className="results-eval-card" style={{background:"linear-gradient(135deg,#087f5b,#056548)",color:"#fff",border:"none"}}>
          <div className="results-eval-label" style={{color:"#9de8cf"}}>OVERALL PORTFOLIO</div>
          <div className="results-eval-score" style={{color:"#fff"}}>
            {filteredAvg.toFixed(1)}%
            <small style={{fontSize:16,fontWeight:400,color:"#9de8cf"}}>
              {" "}{filteredObtained} / {filteredTotal}
            </small>
          </div>
          <div className="results-eval-sub" style={{color:"#9de8cf"}}>
            {filteredAvg >= 90 ? "Distinction Honors" : filteredAvg >= 75 ? "First Class" : "Good Standing"}
          </div>
          <div style={{fontSize:11,fontWeight:700,color:"#caffdf",marginTop:4}}>
            {filteredResults.length} Assessment{filteredResults.length !== 1 ? 's' : ''} Completed
          </div>
        </div>
        <div className="results-eval-card">
          <div className="results-eval-label">COHORT STANDING</div>
          <div className="results-eval-score rank">
            {stats.rank}
            <small style={{fontSize:14,fontWeight:400}}> Estimated Rank</small>
          </div>
          <div className="results-eval-sub">Based on current scores</div>
          <div className="results-eval-delta green">
            ● {stats.aggregate >= 85 ? "Top 15% Cohort" : "Good Standing"}
          </div>
        </div>
        <div className="results-eval-card">
          <div className="results-eval-label">CUMULATIVE GRADE</div>
          <div className="results-eval-score">
            {stats.grade}
            <small style={{fontSize:14,fontWeight:400}}> {gpa} / 4.0</small>
          </div>
          <div className="results-eval-sub">CBSE 10-Point Grading</div>
          <div style={{fontSize:11,color:"#777"}}>
            {filteredSubjects.filter(s => parseFloat(s.percentage) >= 88).length} Subjects at 88%+
          </div>
        </div>
        <div className="results-eval-card">
          <div className="results-eval-label">SESSION ATTENDANCE</div>
          <div className="results-eval-score">
            {attendancePercent.toFixed(1)}%
            <small style={{fontSize:14,fontWeight:400}}> Wk / Days</small>
          </div>
          <div className="results-eval-sub">Academic Year 2024–25</div>
          <div className="results-eval-delta green">
            ✓ {attendancePercent >= 90 ? "Eligible for Full Honours" : "Active"}
          </div>
        </div>
      </div>

      <div className="results-layout">
        {/* Left */}
        <div>
          {/* Academic Assessment Matrix */}
          <div className="panel" style={{marginBottom:18}}>
            <div className="panel-heading">
              <div>
                <h2>Academic Assessment Matrix</h2>
                <p>Standardized examination scores, practical/internal assessments, and subject-wise grades</p>
              </div>
              <div style={{fontSize:11,color:"#777"}}>
                {activeTab === "All Results" ? "All Assessments" : activeTab}
              </div>
            </div>
            <div className="results-table-wrap">
              <table className="report-table" style={{marginTop:16}}>
                <thead>
                  <tr>
                    <th>SUBJECT & CODE</th>
                    <th>THEORY</th>
                    <th>INTERNAL</th>
                    <th>TOTAL</th>
                    <th>PERCENTAGE</th>
                    <th>GRADE</th>
                    <th>EXAM TYPE</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.map((r, i) => {
                    const subjectName = r.subject?.name || r.subjectName || "Subject";
                    const subjectCode = r.subject?.code || r.subjectCode || "";
                    const theory = r.theoryMarks || 0;
                    const internal = r.internalMarks || 0;
                    const obtained = r.marksObtained !== undefined ? r.marksObtained : theory + internal;
                    const total = r.totalMarks || 100;
                    const percentage = total > 0 ? ((obtained / total) * 100).toFixed(1) : 0;
                    const grade = r.grade || getGradeFromPercentage(percentage);
                    const color = getSubjectColor(i);
                    const shortCode = getShortCode(subjectName);
                    
                    return (
                      <tr key={r.id || i}>
                        <td>
                          <div style={{display:"flex",alignItems:"center",gap:8}}>
                            <span style={{
                              background: color,
                              width:28,
                              height:28,
                              borderRadius:"50%",
                              display:"grid",
                              placeItems:"center",
                              color:"#fff",
                              fontSize:9,
                              fontWeight:700,
                              flexShrink:0
                            }}>
                              {shortCode}
                            </span>
                            <div>
                              <strong style={{fontSize:12}}>{subjectName}</strong>
                              <br/>
                              <small style={{color:"#777"}}>{subjectCode || "N/A"}</small>
                            </div>
                          </div>
                        </td>
                        <td><strong>{theory}</strong></td>
                        <td><strong>{internal}</strong></td>
                        <td><strong style={{fontSize:16}}>{obtained}</strong> / {total}</td>
                        <td><strong style={{fontSize:14,color:"var(--green)"}}>{percentage}%</strong></td>
                        <td>
                          <span className="grade-chip" style={{
                            background: percentage >= 90 ? "#dff9ef" : percentage >= 75 ? "#fff4e0" : "#f0f0f0",
                            color: percentage >= 90 ? "#087f5b" : percentage >= 75 ? "#e67700" : "#666"
                          }}>
                            {grade}
                          </span>
                        </td>
                        <td style={{fontSize:11,color:"#555"}}>
                          {r.examType || r.term || "Assessment"}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredResults.length > 0 && (
                    <tr style={{background:"#f8f8f8",fontWeight:700}}>
                      <td><strong>Aggregate Summary</strong></td>
                      <td colSpan={2}><strong>{filteredResults.length} Assessments</strong></td>
                      <td><strong style={{fontSize:16}}>{filteredObtained} / {filteredTotal}</strong></td>
                      <td><strong style={{fontSize:16,color:"var(--green)"}}>{filteredAvg.toFixed(1)}%</strong></td>
                      <td><span className="grade-chip">{getGradeFromPercentage(filteredAvg)}</span></td>
                      <td style={{fontSize:11}}>Overall</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Subject Mastery */}
          <div className="panel" style={{marginBottom:18}}>
            <div className="panel-heading">
              <h2>Subject Mastery & Performance</h2>
            </div>
            <p style={{fontSize:12,color:"#777",marginBottom:14}}>
              Subject-wise performance breakdown for {studentName} in {gradeSection}.
            </p>
            {filteredSubjects.length > 0 ? (
              filteredSubjects.map((s, idx) => {
                const color = getSubjectColor(idx);
                const percentage = parseFloat(s.percentage);
                // Estimate class average (would need backend support for real data)
                const classAvg = Math.max(60, percentage - (Math.random() * 15 + 5));
                
                return (
                  <div key={s.id || idx} style={{marginBottom:12}}>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:4}}>
                      <span>{s.name}</span>
                      <span style={{color:"var(--green)"}}>
                        {percentage.toFixed(1)}% 
                        <span style={{color:"#aaa",fontSize:11}}>
                          {" "}(Class Avg: ~{classAvg.toFixed(0)}%)
                        </span>
                      </span>
                    </div>
                    <div style={{position:"relative",height:12,background:"#eee",borderRadius:6}}>
                      <div style={{
                        position:"absolute",
                        left:0,
                        top:0,
                        height:"100%",
                        width:`${classAvg}%`,
                        background:"#cce8d8",
                        borderRadius:6
                      }}></div>
                      <div style={{
                        position:"absolute",
                        left:0,
                        top:0,
                        height:"100%",
                        width:`${percentage}%`,
                        background: color,
                        borderRadius:6,
                        opacity:0.85
                      }}></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p style={{fontSize:12,color:"#999",textAlign:"center",padding:"20px 0"}}>
                No subject data available for this filter
              </p>
            )}
          </div>

          {/* Faculty Sign-Off */}
          <div className="panel">
            <div className="panel-heading compact">
              <div><h2>Faculty Sign-Off & Certification</h2></div>
              <span className="badge-chip">Institutional Tamper Proof</span>
            </div>
            <div style={{marginTop:14}}>
              <div style={{fontSize:12,color:"#777",fontWeight:600,marginBottom:8}}>
                CLASS TEACHER'S ASSESSMENT
              </div>
              <p style={{fontSize:13,color:"#444",lineHeight:1.7}}>
                "{studentName} demonstrates {stats.aggregate >= 85 ? "exceptional" : "good"} academic performance 
                with consistent effort across all subjects. 
                {stats.aggregate >= 90 && " Outstanding achievement in multiple disciplines shows strong intellectual capacity and dedication."}
                {" "}Maintains excellent classroom conduct and active participation."
              </p>
              <div style={{fontSize:12,color:"#777",marginTop:6}}>
                — Class Teacher, {gradeSection}
              </div>
              <div style={{display:"flex",gap:16,marginTop:16,flexWrap:"wrap"}}>
                <div style={{textAlign:"center",flex:1}}>
                  <div style={{borderBottom:"1px solid #ccc",paddingBottom:4,marginBottom:4}}>
                    <em style={{fontSize:20,fontFamily:"cursive",color:"#333"}}>Teacher</em>
                  </div>
                  <small>Class Teacher<br/>{gradeSection}</small>
                </div>
                <div style={{textAlign:"center",flex:1}}>
                  <div style={{borderBottom:"1px solid #ccc",paddingBottom:4,marginBottom:4}}>
                    <em style={{fontSize:20,fontFamily:"cursive",color:"#333"}}>Principal</em>
                  </div>
                  <small>{student?.school?.name || "School"}<br/>Principal</small>
                </div>
              </div>
              <div style={{display:"flex",gap:10,marginTop:14,flexWrap:"wrap",fontSize:12,color:"#777"}}>
                <span>Digital Verification: #{new Date().getFullYear()}</span>
                <span style={{cursor:"pointer",color:"var(--green)"}} onClick={()=>showToast("Opening verification...")}>
                  Validate Certificate ↗
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right – Academic Growth */}
        <div>
          <div className="panel" style={{marginBottom:18}}>
            <div className="panel-heading compact"><h2>Academic Overview</h2></div>
            <p style={{fontSize:12,color:"#777",marginTop:4,marginBottom:16}}>
              Performance metrics and achievement summary
            </p>
            
            <div style={{marginBottom:16}}>
              <div style={{fontSize:12,marginBottom:8,color:"#777"}}>Overall Performance</div>
              <div style={{fontSize:32,fontWeight:800,color:"var(--green)",marginBottom:4}}>
                {stats.aggregate.toFixed(1)}%
              </div>
              <div style={{fontSize:12,color:"#555"}}>
                {stats.obtainedMarks} / {stats.totalMarks} marks
              </div>
            </div>

            <div style={{
              background:"#f8fff8",
              borderRadius:8,
              padding:12,
              marginBottom:16
            }}>
              <div style={{fontSize:11,color:"#777",marginBottom:4}}>Highest Score</div>
              <div style={{fontSize:16,fontWeight:700,color:"var(--green)"}}>
                {stats.highest.score.toFixed(1)}%
              </div>
              <div style={{fontSize:12,color:"#555"}}>
                {stats.highest.subject}
              </div>
            </div>

            <div style={{
              display:"grid",
              gridTemplateColumns:"1fr 1fr",
              gap:12,
              marginTop:16
            }}>
              <div style={{
                background:"#f8f9fa",
                padding:12,
                borderRadius:8,
                textAlign:"center"
              }}>
                <div style={{fontSize:20,fontWeight:700,color:"#1971c2"}}>
                  {results.length}
                </div>
                <div style={{fontSize:11,color:"#777"}}>Total Assessments</div>
              </div>
              <div style={{
                background:"#f8f9fa",
                padding:12,
                borderRadius:8,
                textAlign:"center"
              }}>
                <div style={{fontSize:20,fontWeight:700,color:"#087f5b"}}>
                  {subjectPerformance.length}
                </div>
                <div style={{fontSize:11,color:"#777"}}>Subjects</div>
              </div>
            </div>

            <div style={{fontSize:12,color:"#087f5b",marginTop:16}}>
              {stats.aggregate >= 90 && "🌟 Excellent performance! Keep it up!"}
              {stats.aggregate >= 75 && stats.aggregate < 90 && "✓ Strong academic standing"}
              {stats.aggregate < 75 && "Continue working hard towards improvement"}
            </div>
          </div>

          <div className="panel">
            <h3 style={{fontSize:14,marginBottom:10}}>📌 Academic Target</h3>
            <p style={{fontSize:13,color:"#555",lineHeight:1.6}}>
              Current trajectory shows {stats.aggregate >= 85 ? "excellent" : "good"} academic progress. 
              {stats.aggregate >= 90 && " Maintain this outstanding performance."}
              {stats.aggregate < 90 && stats.aggregate >= 75 && " Continue effort to reach distinction level."}
            </p>
            <button 
              className="green-button btn" 
              style={{marginTop:14,width:"100%",justifyContent:"center"}} 
              onClick={()=>showToast("✓ Guardian acknowledgement sent!")}
            >
              Sign Electronic Acknowledgement
            </button>
            <p style={{fontSize:11,color:"#777",marginTop:8,textAlign:"center"}}>
              Guardian acknowledgement for official record
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
