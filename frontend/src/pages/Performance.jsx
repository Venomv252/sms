import React, { useState, useEffect } from "react";
import { AlertCircle, TrendingUp } from "lucide-react";
import { apiGet } from "../api.js";
import { 
  calculateAverageScore, 
  getGradeFromPercentage, 
  getSubjectPerformance,
  getClassStanding 
} from "../hooks/useDashboard.js";

export default function Performance({ showToast }) {
  const [tab, setTab] = useState("Overview");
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
    highest: { score: 0, subject: "N/A" },
    vsClassAvg: 0
  });

  const tabs = ["Overview", "Subject Breakdown", "Detailed Table", "Progress Trend"];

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

        // Calculate vs class average (mock - would need backend support)
        const vsClassAvg = avgScore > 75 ? (avgScore - 75).toFixed(1) : 0;

        setStats({
          aggregate: avgScore,
          totalMarks: totalMax,
          obtainedMarks: totalObtained,
          grade,
          rank,
          highest,
          vsClassAvg
        });

        setResults(resultsData);
        setStudent(studentData);
        setSubjectPerformance(subjects);
        setLoading(false);
      } catch (err) {
        setError(err.message || "Failed to load performance data");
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
          <p>Loading performance data...</p>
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

  if (results.length === 0) {
    return (
      <div className="page-container">
        <div className="breadcrumb">Assessments &amp; Records &nbsp;•&nbsp; Performance Analytics</div>
        <h1 className="page-title">Academic Performance Analytics</h1>
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <TrendingUp size={48} style={{ opacity: 0.3, marginBottom: "16px" }} />
          <p>No assessment results available yet</p>
        </div>
      </div>
    );
  }

  const gradeSection = student 
    ? `Grade ${student.grade}-${student.section}` 
    : "Your Class";

  return (
    <div className="page-container">
      <div className="breadcrumb">Assessments &amp; Records &nbsp;•&nbsp; Performance Analytics</div>
      <div className="page-header-row" style={{flexWrap:"wrap",gap:14}}>
        <div>
          <h1 className="page-title">Academic Performance Analytics</h1>
          <p className="page-subtitle">
            Comprehensive subject-wise breakdown and performance analysis for {gradeSection}.
          </p>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <button 
            className="outline-btn btn" 
            onClick={()=>showToast("Exporting performance report...")}
          >
            ⬇ Export Report
          </button>
          <button 
            className="green-button btn" 
            onClick={()=>showToast("Sharing with guardian...")}
          >
            ↗ Share with Guardian
          </button>
        </div>
      </div>

      {/* Top stats */}
      <div className="desktop-summary-grid" style={{marginBottom:20}}>
        <div className="summary-card">
          <div className="summary-heading"><span>AGGREGATE SCORE</span></div>
          <strong className="green-number">{stats.aggregate}%</strong>
          <p>({stats.obtainedMarks} / {stats.totalMarks} pts)</p>
          <div className="grade-pill">Grade {stats.grade}</div>
        </div>
        <div className="summary-card">
          <div className="summary-heading"><span>CLASS STANDING</span></div>
          <strong>Rank {stats.rank}</strong>
          <p>Estimated position</p>
          <div className="summary-footer">Based on {results.length} assessments</div>
        </div>
        <div className="summary-card">
          <div className="summary-heading"><span>HIGHEST SCORE</span></div>
          <strong className="green-number">{stats.highest.score}%</strong>
          <p>{stats.highest.subject}</p>
          <div className="summary-footer">Best performing subject</div>
        </div>
        <div className="summary-card">
          <div className="summary-heading"><span>TOTAL ASSESSMENTS</span></div>
          <strong>{results.length}</strong>
          <p>Completed evaluations</p>
          <div className="summary-footer">Across {subjectPerformance.length} subjects</div>
        </div>
      </div>

      {/* Tab toggle */}
      <div className="view-toggle" style={{marginBottom:20,width:"fit-content"}}>
        {tabs.map(t=>(
          <button 
            key={t} 
            className={tab===t?"active":""} 
            onClick={()=>setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {tab==="Overview" && (
        <div className="performance-body" style={{display:"grid",gridTemplateColumns:"38% 62%",gap:20,alignItems:"start"}}>
          {/* Donut Chart */}
          <div className="panel">
            <div 
              className="donut" 
              style={{
                width:200,
                height:200,
                margin:"0 auto",
                background: subjectPerformance.length > 0
                  ? `conic-gradient(${subjectPerformance.map((s, i) => {
                      const startPercent = subjectPerformance
                        .slice(0, i)
                        .reduce((sum, sub) => sum + parseFloat(sub.percentage), 0) / subjectPerformance.length;
                      const endPercent = startPercent + (parseFloat(s.percentage) / subjectPerformance.length);
                      const colors = ["#087f5b", "#20a77a", "#495057", "#e67700", "#1971c2", "#7048e8"];
                      return `${colors[i % colors.length]} ${startPercent}% ${endPercent}%`;
                    }).join(", ")})`
                  : "#eee"
              }}
            >
              <div style={{width:140,height:140}}>
                <strong style={{fontSize:28}}>{stats.aggregate}%</strong>
                <span style={{fontSize:12}}>OVERALL</span>
              </div>
            </div>
            <div className="legend" style={{marginTop:16}}>
              {subjectPerformance.map((s, i) => {
                const colors = ["#087f5b", "#20a77a", "#495057", "#e67700", "#1971c2", "#7048e8"];
                return (
                  <span key={s.id}>
                    <i style={{background: colors[i % colors.length]}}></i>
                    {s.name} ({s.percentage}%)
                  </span>
                );
              })}
            </div>
          </div>

          {/* Subject List */}
          <div className="panel">
            {subjectPerformance.map((s, i) => {
              const colors = ["#087f5b", "#20a77a", "#495057", "#e67700", "#1971c2", "#7048e8"];
              const color = colors[i % colors.length];
              const shortCode = s.code?.substring(0, 2).toUpperCase() || s.name.substring(0, 2).toUpperCase();
              
              return (
                <div className="subject-row" key={s.id}>
                  <div className="subject-top">
                    <div className="subject-name">
                      <span style={{background: color}}>{shortCode}</span>
                      <div>
                        <strong>{s.name}</strong>
                        <small>{s.code || "Subject Code"}</small>
                      </div>
                    </div>
                    <div className="subject-score">
                      <strong>{s.percentage}</strong>/100
                      <span>{s.grade}</span>
                    </div>
                  </div>
                  <div className="class-average">
                    <span>Assessments: {s.scores.length}</span>
                    <span>Total: {s.obtainedMarks}/{s.totalMarks} marks</span>
                  </div>
                  <div className="progress">
                    <div style={{width:`${s.percentage}%`, background: color}}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab==="Subject Breakdown" && (
        <div className="panel">
          <h2 style={{marginBottom:20,fontSize:16}}>Subject-wise Performance Breakdown</h2>
          {subjectPerformance.map((s, i) => {
            const colors = ["#087f5b", "#20a77a", "#495057", "#e67700", "#1971c2", "#7048e8"];
            const color = colors[i % colors.length];
            
            return (
              <div key={s.id} style={{marginBottom:16}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6,fontSize:13}}>
                  <span>{s.name}</span>
                  <span>
                    <strong style={{color}}>{s.percentage}%</strong> &nbsp;
                    <span style={{color:"#aaa"}}>({s.obtainedMarks}/{s.totalMarks} marks)</span>
                  </span>
                </div>
                <div style={{position:"relative",height:14,background:"#eee",borderRadius:8}}>
                  <div style={{
                    position:"absolute",
                    left:0,
                    top:0,
                    height:"100%",
                    width:`${s.percentage}%`,
                    background: color,
                    borderRadius:8,
                    opacity:0.85
                  }}></div>
                </div>
                <div style={{
                  display:"flex",
                  justifyContent:"space-between",
                  fontSize:11,
                  color:"#777",
                  marginTop:4
                }}>
                  <span>{s.scores.length} assessment{s.scores.length !== 1 ? 's' : ''}</span>
                  <span>Grade: {s.grade}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab==="Detailed Table" && (
        <div className="panel">
          <table className="report-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Code</th>
                <th>Assessments</th>
                <th>Obtained</th>
                <th>Total</th>
                <th>Percentage</th>
                <th>Grade</th>
              </tr>
            </thead>
            <tbody>
              {subjectPerformance.map((s, i) => {
                const colors = ["#087f5b", "#20a77a", "#495057", "#e67700", "#1971c2", "#7048e8"];
                const color = colors[i % colors.length];
                
                return (
                  <tr key={s.id}>
                    <td>
                      <span style={{
                        background: color,
                        width:10,
                        height:10,
                        borderRadius:"50%",
                        display:"inline-block",
                        marginRight:7
                      }}></span>
                      <strong>{s.name}</strong>
                    </td>
                    <td>{s.code || "N/A"}</td>
                    <td>{s.scores.length}</td>
                    <td>{s.obtainedMarks}</td>
                    <td>{s.totalMarks}</td>
                    <td><strong style={{fontSize:16}}>{s.percentage}%</strong></td>
                    <td><span className="grade-chip">{s.grade}</span></td>
                  </tr>
                );
              })}
              <tr style={{background:"#f8f8f8",fontWeight:700}}>
                <td colSpan={3}><strong>Overall Aggregate</strong></td>
                <td><strong>{stats.obtainedMarks}</strong></td>
                <td><strong>{stats.totalMarks}</strong></td>
                <td><strong>{stats.aggregate}%</strong></td>
                <td><span className="grade-chip">{stats.grade}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {tab==="Progress Trend" && (
        <div className="panel">
          <h2 style={{marginBottom:16,fontSize:16}}>Subject-wise Progress</h2>
          
          <div style={{
            background:"#f8f8ff",
            borderRadius:12,
            padding:"20px",
            marginBottom:20,
            textAlign:"center"
          }}>
            <div style={{fontSize:32,fontWeight:800,color:"var(--green)"}}>
              {stats.aggregate}%
            </div>
            <div style={{fontSize:13,color:"#777",marginTop:4}}>
              Current Overall Average
            </div>
            <div style={{fontSize:12,color:"#555",marginTop:8}}>
              Based on {results.length} assessments across {subjectPerformance.length} subjects
            </div>
          </div>

          {subjectPerformance.map((s, i) => {
            const colors = ["#087f5b", "#20a77a", "#495057", "#e67700", "#1971c2", "#7048e8"];
            const color = colors[i % colors.length];
            
            return (
              <div key={s.id} style={{marginBottom:12}}>
                <div style={{
                  display:"flex",
                  justifyContent:"space-between",
                  fontSize:12,
                  marginBottom:4
                }}>
                  <span>{s.name}</span>
                  <strong style={{color}}>{s.percentage}%</strong>
                </div>
                <div className="progress" style={{height:8}}>
                  <div style={{width:`${s.percentage}%`,background: color}}></div>
                </div>
              </div>
            );
          })}
          
          <button 
            className="green-button btn" 
            style={{marginTop:16,width:"100%"}} 
            onClick={()=>showToast("Downloading progress report...")}
          >
            ⬇ Download Progress Report
          </button>
        </div>
      )}
    </div>
  );
}
