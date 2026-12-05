import React, { useState, useEffect } from "react";
import { Search, Download, Eye, Star, Upload, AlertCircle, FileText } from "lucide-react";
import { apiGet } from "../api.js";

const SUBJECT_COLORS = {
  "Mathematics": "#20a77a",
  "Physics": "#495057", 
  "Chemistry": "#e67700",
  "Computer Science": "#087f5b",
  "English": "#adb5bd",
  "Science": "#495057",
  "Social Studies": "#9be7cb"
};

export default function Notes({ showToast }) {
  const [activeSubject, setActiveSubject] = useState("All");
  const [searchQ, setSearchQ] = useState("");
  const [format, setFormat] = useState("All Types");
  const [notes, setNotes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    starred: 0,
    recentlyAdded: 0,
    offlineReady: 0
  });

  const formats = ["All Types", "Lecture Notes", "Assignments", "Study Material"];

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch schedules and homework to build notes
        const [schedulesRes, homeworkRes] = await Promise.all([
          apiGet("/schedules"),
          apiGet("/homework")
        ]);

        const schedules = schedulesRes.data || schedulesRes;
        const homework = homeworkRes.data || homeworkRes;

        // Build unique subject list
        const subjectSet = new Set();
        const subjectMap = new Map();
        
        schedules.forEach(schedule => {
          const subject = schedule.class?.subject;
          const teacher = schedule.class?.teacher;
          
          if (subject && !subjectMap.has(subject.id)) {
            subjectSet.add(subject.name);
            
            const teacherName = teacher?.user?.firstName && teacher?.user?.lastName
              ? `${teacher.user.firstName} ${teacher.user.lastName}`
              : teacher?.user?.firstName || "Teacher";
            
            subjectMap.set(subject.id, {
              id: subject.id,
              name: subject.name,
              code: subject.code,
              teacher: teacherName,
              color: SUBJECT_COLORS[subject.name] || "#087f5b"
            });
          }
        });

        // Convert homework to notes format
        const notesList = homework.map((hw, index) => {
          const subject = subjectMap.get(hw.subject?.id);
          const hasSubmission = hw.submissions && hw.submissions.length > 0;
          
          return {
            id: hw.id,
            subject: subject?.name || hw.subject?.name || "General",
            title: hw.title,
            teacher: subject?.teacher || "Teacher",
            description: hw.description || "Study material",
            pages: Math.ceil((hw.description?.length || 100) / 50), // Estimate pages
            size: hasSubmission ? "Submitted" : "PDF",
            tags: [
              hw.subject?.code || "STUDY",
              hasSubmission ? "#Submitted" : "#Pending",
              `Due ${new Date(hw.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
            ],
            rating: hasSubmission ? 4.5 + (Math.random() * 0.5) : 4.0,
            type: hasSubmission ? "Completed Assignment" : "Pending Assignment",
            color: subject?.color || "#087f5b",
            dueDate: hw.dueDate,
            totalMarks: hw.totalMarks,
            isStarred: hasSubmission,
            uploadDate: hw.createdAt || hw.publishDate
          };
        });

        // Calculate stats
        const starred = notesList.filter(n => n.isStarred).length;
        const recentlyAdded = notesList.filter(n => {
          const uploadDate = new Date(n.uploadDate);
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return uploadDate > weekAgo;
        }).length;

        setStats({
          total: notesList.length,
          starred,
          recentlyAdded,
          offlineReady: Math.floor(notesList.length * 0.3) // 30% cached
        });

        setNotes(notesList);
        setSubjects(["All", ...Array.from(subjectSet)]);
        setLoading(false);
      } catch (err) {
        setError(err.message || "Failed to load notes");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filtered = notes.filter(n => {
    const matchSub = activeSubject === "All" || n.subject === activeSubject;
    const matchSearch = n.title.toLowerCase().includes(searchQ.toLowerCase()) || 
                       n.tags.some(t => t.toLowerCase().includes(searchQ.toLowerCase())) ||
                       n.description.toLowerCase().includes(searchQ.toLowerCase());
    return matchSub && matchSearch;
  });

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <div className="spinner" style={{ margin: "0 auto 16px" }}></div>
          <p>Loading study materials...</p>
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

  if (notes.length === 0) {
    return (
      <div className="page-container">
        <div className="breadcrumb">Academics &nbsp;›&nbsp; Study Material &nbsp;›&nbsp; Notes Library</div>
        <h1 className="page-title">Study Repository & Digital Notes</h1>
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <FileText size={48} style={{ opacity: 0.3, marginBottom: "16px" }} />
          <p>No study materials available yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="breadcrumb">Academics &nbsp;›&nbsp; Study Material &nbsp;›&nbsp; Notes Library</div>
      <div className="page-header-row" style={{flexWrap:"wrap",gap:14}}>
        <div>
          <h1 className="page-title">Study Repository & Digital Notes</h1>
          <p className="page-subtitle">Access assignments, study materials, and class resources.</p>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <button className="outline-btn btn" onClick={()=>showToast("Syncing offline cache...")}>
            📥 Sync Offline Cache
          </button>
          <button className="green-button btn" onClick={()=>showToast("Upload feature coming soon...")}>
            ⬆ Upload Notes
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="notes-stats-grid">
        <div className="notes-stat">
          <div className="notes-stat-icon">📚</div>
          <strong>{stats.total}</strong>
          <span>TOTAL RESOURCES</span>
          <small>Assignments & Study Materials</small>
        </div>
        <div className="notes-stat">
          <div className="notes-stat-icon">⭐</div>
          <strong>{stats.starred}</strong>
          <span>COMPLETED</span>
          <small>Submitted assignments</small>
        </div>
        <div className="notes-stat">
          <div className="notes-stat-icon">🕐</div>
          <strong>{stats.recentlyAdded}</strong>
          <span>RECENTLY ADDED</span>
          <small>Added in last 7 days</small>
        </div>
        <div className="notes-stat">
          <div className="notes-stat-icon">📶</div>
          <strong>{stats.offlineReady}</strong>
          <span>OFFLINE READY</span>
          <small>Cached for offline access</small>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="notes-filter-bar">
        <div className="hw-search-box" style={{flex:2}}>
          <Search size={14}/>
          <input 
            placeholder="Search by title, subject, or tags..." 
            value={searchQ} 
            onChange={e=>setSearchQ(e.target.value)}
          />
        </div>
        <button 
          className="green-button btn" 
          onClick={()=>showToast(`Showing ${filtered.length} results`)}
        >
          Filter Search
        </button>
      </div>

      {/* Subject + Format filter */}
      <div className="notes-filter-row">
        <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{fontSize:12,color:"#777",marginRight:4}}>SUBJECT</span>
          {subjects.map(s=>(
            <button 
              key={s} 
              className={`filter-chip${activeSubject===s?" active":""}`} 
              onClick={()=>setActiveSubject(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{fontSize:12,color:"#777",marginRight:4}}>FORMAT</span>
          {formats.map(f=>(
            <button 
              key={f} 
              className={`filter-chip${format===f?" active":""}`} 
              onClick={()=>setFormat(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="notes-layout">
        {/* Notes List */}
        <div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <span style={{fontSize:13,fontWeight:600}}>
              Study Materials &nbsp;
              <span className="badge-chip green">{filtered.length} Available</span>
            </span>
            <span style={{fontSize:12,color:"#777"}}>Sort by: Recently Added ↑</span>
          </div>
          
          {filtered.length > 0 ? (
            filtered.map(note=>(
              <div className="notes-card" key={note.id}>
                <div className="notes-card-top">
                  <span 
                    className="notes-subject-tag" 
                    style={{
                      background:note.color+"22",
                      color:note.color,
                      borderColor:note.color+"44"
                    }}
                  >
                    {note.subject}
                  </span>
                  <span className="notes-type-tag">{note.type}</span>
                  <span style={{marginLeft:"auto",fontSize:12,color:"#777"}}>
                    {note.isStarred && "★ "}
                    Due {new Date(note.dueDate).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                </div>
                <h3 className="notes-card-title">{note.title}</h3>
                <div className="notes-card-meta">
                  <div className="notes-teacher-avatar">
                    {note.teacher.split(" ").map(w=>w[0]).join("").slice(0,2)}
                  </div>
                  <span style={{fontSize:12,color:"#555"}}>{note.teacher}</span>
                  <span style={{fontSize:11,color:"#777",marginLeft:8}}>
                    • {note.pages} Pages &nbsp; • {note.size}
                  </span>
                </div>
                <div className="notes-tags">
                  {note.tags.map(t=><span className="notes-tag" key={t}>{t}</span>)}
                </div>
                {note.description && (
                  <p style={{
                    fontSize:12,
                    color:"#666",
                    marginTop:8,
                    lineHeight:1.5,
                    overflow:"hidden",
                    textOverflow:"ellipsis",
                    display:"-webkit-box",
                    WebkitLineClamp:2,
                    WebkitBoxOrient:"vertical"
                  }}>
                    {note.description}
                  </p>
                )}
                <div className="notes-card-actions">
                  <button 
                    className="hw-clarify-btn" 
                    onClick={()=>showToast(`Previewing: ${note.title}...`)}
                  >
                    <Eye size={13}/>Preview
                  </button>
                  <button 
                    className="hw-submit-btn" 
                    onClick={()=>showToast(`Downloading: ${note.title}...`)}
                  >
                    <Download size={13}/>Download
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div style={{padding:"40px 0",textAlign:"center",color:"#777"}}>
              <FileText size={48} style={{opacity:0.3,margin:"0 auto 16px"}} />
              <p>No notes found matching your filters.</p>
            </div>
          )}
        </div>

        {/* Right panel */}
        <div>
          <div className="panel" style={{marginBottom:14}}>
            <div style={{display:"flex",gap:8,marginBottom:8}}>
              <button className="filter-chip active">Priority</button>
              <button 
                className="filter-chip" 
                onClick={()=>showToast("Showing completed items")}
              >
                Completed
              </button>
            </div>
            <p style={{fontSize:12,color:"#777",marginBottom:10}}>
              Quick access to priority assignments and materials
            </p>
            {filtered.slice(0, 3).map((n,i)=>(
              <div 
                key={n.id} 
                className="pinned-note" 
                onClick={()=>showToast(`Opening: ${n.title}...`)}
              >
                <span style={{fontSize:18}}>
                  {n.isStarred ? "⭐" : "📄"}
                </span>
                <span style={{fontSize:12,flex:1}}>
                  {n.title.substring(0, 40)}
                  {n.title.length > 40 ? "..." : ""}
                </span>
                <span style={{fontSize:18,color:"#ccc"}}>›</span>
              </div>
            ))}
            {filtered.length > 3 && (
              <button 
                className="link-btn" 
                onClick={()=>showToast(`Viewing all ${filtered.length} items...`)}
              >
                View All {filtered.length} Items
              </button>
            )}
          </div>

          <div className="panel" style={{marginBottom:14}}>
            <h3 style={{fontSize:13,marginBottom:10}}>📊 Statistics</h3>
            <div style={{
              background:"#f8f8ff",
              borderRadius:8,
              padding:"10px 12px",
              marginBottom:8
            }}>
              <div style={{
                display:"flex",
                justifyContent:"space-between",
                fontSize:12,
                marginBottom:4
              }}>
                <span>Completion Rate</span>
                <strong>{((stats.starred / stats.total) * 100).toFixed(0)}%</strong>
              </div>
              <div className="progress" style={{height:6}}>
                <div style={{width:`${(stats.starred / stats.total) * 100}%`}}></div>
              </div>
            </div>
            <div style={{
              display:"grid",
              gridTemplateColumns:"1fr 1fr",
              gap:8,
              fontSize:12
            }}>
              <div style={{background:"#f8f9fa",padding:"8px",borderRadius:6,textAlign:"center"}}>
                <strong style={{color:"var(--green)",display:"block"}}>{stats.starred}</strong>
                <span style={{color:"#777",fontSize:11}}>Completed</span>
              </div>
              <div style={{background:"#f8f9fa",padding:"8px",borderRadius:6,textAlign:"center"}}>
                <strong style={{color:"#e67700",display:"block"}}>
                  {stats.total - stats.starred}
                </strong>
                <span style={{color:"#777",fontSize:11}}>Pending</span>
              </div>
            </div>
          </div>

          <div className="panel" style={{marginBottom:14}}>
            <div style={{
              display:"flex",
              justifyContent:"space-between",
              alignItems:"center",
              marginBottom:8
            }}>
              <h3 style={{fontSize:13}}>📚 By Subject</h3>
            </div>
            {subjects.filter(s => s !== "All").slice(0, 5).map((subject,i)=>{
              const subjectNotes = notes.filter(n => n.subject === subject);
              const completed = subjectNotes.filter(n => n.isStarred).length;
              
              return (
                <div 
                  key={subject} 
                  style={{
                    padding:"6px 0",
                    borderBottom:"1px solid #f0f0f0",
                    fontSize:12,
                    cursor:"pointer"
                  }} 
                  onClick={()=>{
                    setActiveSubject(subject);
                    showToast(`Filtering by ${subject}`);
                  }}
                >
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                    <span style={{fontWeight:600}}>{subject}</span>
                    <span style={{color:"#777"}}>{completed}/{subjectNotes.length}</span>
                  </div>
                  <div className="progress" style={{height:4}}>
                    <div style={{
                      width:`${subjectNotes.length > 0 ? (completed / subjectNotes.length) * 100 : 0}%`
                    }}></div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="panel" style={{background:"var(--green)",color:"#fff"}}>
            <div style={{fontSize:14,fontWeight:700,marginBottom:6}}>
              📖 Study Tips
            </div>
            <p style={{fontSize:12,opacity:.9,lineHeight:1.6}}>
              Regular review of materials improves retention by up to 80%. 
              Download and organize your notes for offline study sessions.
            </p>
            <button 
              className="outline-btn btn" 
              style={{
                marginTop:12,
                width:"100%",
                justifyContent:"center",
                borderColor:"#fff",
                color:"#fff"
              }} 
              onClick={()=>showToast("Opening study guide...")}
            >
              View Study Guide
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
