import React, { useState, useEffect } from "react";
import { AlertCircle, Bell } from "lucide-react";
import { apiGet } from "../api.js";

const categories = ["All Notices","Academic","Examinations","Sports","Administration","Events"];

export default function Notices({ showToast }) {
  const [activeCategory, setActiveCategory] = useState("All Notices");
  const [searchQ, setSearchQ] = useState("");
  const [notices, setNotices] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [noticesRes, studentRes] = await Promise.all([
          apiGet("/notices"),
          apiGet("/students/me")
        ]);

        const noticesData = noticesRes.data || noticesRes;
        const studentData = studentRes.data || studentRes;

        setNotices(noticesData);
        setStudent(studentData);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load notices:", err);
        setError(err.message || "Failed to load notices data");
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
          <p>Loading notices...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="breadcrumb">OFFICIAL CAMPUS GAZETTES</div>
        <h1 className="page-title">Campus Circulars & Official Notice Board</h1>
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

  const schoolName = student?.school?.name || "School";
  
  // Filter notices by category and search
  const filtered = notices.filter(n => {
    const matchCat = activeCategory === "All Notices" || 
                     n.category?.toLowerCase() === activeCategory.toLowerCase() ||
                     (activeCategory === "Events" && (n.category?.toLowerCase().includes("event") || n.category?.toLowerCase().includes("holiday")));
    const matchSearch = !searchQ || 
                        n.title?.toLowerCase().includes(searchQ.toLowerCase()) || 
                        n.content?.toLowerCase().includes(searchQ.toLowerCase());
    return matchCat && matchSearch;
  });

  // Get urgent notices (HIGH or URGENT priority)
  const urgentNotice = notices.find(n => 
    n.priority === "URGENT" || n.priority === "HIGH"
  );

  // Tag color mapping
  const tagColor = (category) => {
    const cat = category?.toLowerCase() || "";
    if(cat.includes("academic") || cat.includes("exam")) return {bg:"#dde8ff",color:"#1971c2"};
    if(cat.includes("sport")) return {bg:"#dff9ef",color:"#087f5b"};
    if(cat.includes("event") || cat.includes("holiday")) return {bg:"#fff4e0",color:"#e67700"};
    if(cat.includes("admin")) return {bg:"#f3f3ff",color:"#7048e8"};
    return {bg:"#f8f8f8",color:"#555"};
  };

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return "Recently";
    const date = new Date(dateStr);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 14) return "Last week";
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="page-container">
      {/* Urgent Advisory Banner */}
      {urgentNotice && (
        <div className="notices-banner">
          <div style={{fontSize:24,flexShrink:0}}>⚠️</div>
          <div style={{flex:1,minWidth:200}}>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:6,alignItems:"center"}}>
              <span className="badge-chip red">
                {urgentNotice.priority === "URGENT" ? "URGENT NOTICE" : "HIGH PRIORITY"}
              </span>
              {urgentNotice.expiryDate && (
                <span style={{fontSize:11,color:"#9de8cf"}}>
                  ● Valid until {new Date(urgentNotice.expiryDate).toLocaleDateString()}
                </span>
              )}
            </div>
            <h3 style={{color:"#fff",fontSize:16,marginBottom:6,lineHeight:1.3}}>
              {urgentNotice.title}
            </h3>
            <p style={{fontSize:12,color:"rgba(255,255,255,0.85)",lineHeight:1.5}}>
              {urgentNotice.content?.substring(0, 200)}
              {urgentNotice.content?.length > 200 ? "..." : ""}
            </p>
          </div>
          <div style={{display:"flex",gap:8,flexShrink:0,flexWrap:"wrap",alignSelf:"flex-start"}}>
            <button 
              className="outline-btn btn" 
              style={{borderColor:"rgba(255,255,255,.5)",color:"#fff",background:"rgba(255,255,255,.1)"}} 
              onClick={()=>showToast("Downloading notice...")}
            >
              ⬇ Download
            </button>
            <button 
              className="btn" 
              style={{background:"#fff",color:"var(--green)"}} 
              onClick={()=>showToast("Opening full notice...")}
            >
              Read More →
            </button>
          </div>
        </div>
      )}

      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",flexWrap:"wrap",gap:12,marginBottom:16}}>
        <div>
          <div className="breadcrumb">OFFICIAL CAMPUS GAZETTES • {schoolName}</div>
          <h1 className="page-title">Campus Circulars & Official Notice Board</h1>
        </div>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <div className="hw-search-box" style={{width:240}}>
            <input 
              placeholder="Search notices..." 
              value={searchQ} 
              onChange={e=>setSearchQ(e.target.value)}
            />
          </div>
          <button 
            className="outline-btn btn" 
            onClick={()=>showToast("Opening archive...")}
          >
            Archive
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="hw-tabs" style={{marginBottom:20}}>
        {categories.map(c=>(
          <button 
            key={c} 
            className={`hw-tab${activeCategory===c?" active":""}`} 
            onClick={()=>setActiveCategory(c)}
          >
            {c} {activeCategory===c && `(${filtered.length})`}
          </button>
        ))}
      </div>

      {notices.length === 0 ? (
        <div style={{padding:"60px 20px",textAlign:"center",color:"#999"}}>
          <Bell size={48} style={{opacity:0.3,marginBottom:"16px"}} />
          <p>No notices available</p>
        </div>
      ) : (
        <div className="notices-layout">
          {/* Left – Notices */}
          <div>
            {filtered.length === 0 ? (
              <div style={{padding:"40px 20px",textAlign:"center",color:"#999"}}>
                <p>No notices found matching your criteria</p>
              </div>
            ) : (
              filtered.map((n,i)=>{
                const tc = tagColor(n.category);
                const isUrgent = n.priority === "URGENT" || n.priority === "HIGH";
                
                return (
                  <div key={n.id} className="notice-full-card">
                    <div className="notice-card-header">
                      <span 
                        className="notice-dept-tag" 
                        style={{background:tc.bg,color:tc.color}}
                      >
                        {n.category || "General"}
                      </span>
                      <div style={{display:"flex",gap:8,marginLeft:"auto",flexWrap:"wrap"}}>
                        {isUrgent && (
                          <span className="badge-chip red">
                            {n.priority}
                          </span>
                        )}
                        <span className="notice-ref">
                          {formatDate(n.publishDate)}
                        </span>
                      </div>
                    </div>
                    <h3 className="notice-full-title">{n.title}</h3>
                    <p className="notice-full-text">
                      {n.content?.length > 300 
                        ? `${n.content.substring(0, 300)}...` 
                        : n.content}
                    </p>
                    {n.expiryDate && (
                      <div style={{
                        fontSize:11,
                        color:"#777",
                        marginTop:8,
                        padding:"6px 10px",
                        background:"#f8f8f8",
                        borderRadius:6
                      }}>
                        📅 Valid until: {new Date(n.expiryDate).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </div>
                    )}
                    <div className="notice-card-footer">
                      <span style={{fontSize:11,color:"#777"}}>
                        Published {formatDate(n.publishDate)}
                      </span>
                      {isUrgent ? (
                        <>
                          <button 
                            className="outline-btn btn" 
                            style={{fontSize:12}} 
                            onClick={()=>showToast("Downloading notice...")}
                          >
                            ⬇ Download
                          </button>
                          <button 
                            className="green-button btn" 
                            style={{fontSize:12}} 
                            onClick={()=>showToast("✓ Acknowledged!")}
                          >
                            Acknowledge
                          </button>
                        </>
                      ) : (
                        <button 
                          className="link-btn" 
                          onClick={()=>showToast(`Reading: ${n.title}...`)}
                        >
                          Read More →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right */}
          <div>
            <div className="panel" style={{marginBottom:14}}>
              <h3 style={{fontSize:13,marginBottom:12}}>📊 Notice Statistics</h3>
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
                    color:"#1971c2",
                    marginBottom:4
                  }}>
                    {notices.length}
                  </strong>
                  <span style={{fontSize:11,color:"#777"}}>Total Active</span>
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
                    color:"#d63333",
                    marginBottom:4
                  }}>
                    {notices.filter(n => n.priority === "URGENT" || n.priority === "HIGH").length}
                  </strong>
                  <span style={{fontSize:11,color:"#777"}}>Urgent</span>
                </div>
              </div>
            </div>

            <div className="panel" style={{marginBottom:14}}>
              <h3 style={{fontSize:13,marginBottom:10}}>📂 Categories</h3>
              {["Academic", "Examinations", "Sports", "Administration", "Events"].map((cat)=>{
                const count = notices.filter(n => 
                  n.category?.toLowerCase().includes(cat.toLowerCase())
                ).length;
                return (
                  <div 
                    key={cat} 
                    style={{
                      display:"flex",
                      justifyContent:"space-between",
                      padding:"5px 0",
                      fontSize:13,
                      cursor:"pointer",
                      borderBottom:"1px solid #f5f5f5"
                    }} 
                    onClick={()=>setActiveCategory(cat)}
                  >
                    <span>#{cat}</span>
                    <span style={{color:"#777"}}>{count}</span>
                  </div>
                );
              })}
            </div>

            <div className="panel">
              <h3 style={{fontSize:13,marginBottom:8}}>📮 Administration Office</h3>
              <p style={{fontSize:12,color:"#555"}}>
                {schoolName}
              </p>
              <p style={{fontSize:12,color:"#555",marginTop:4}}>
                For queries about official circulars:
              </p>
              <a 
                href={`mailto:admin@${schoolName.toLowerCase().replace(/\s+/g, '')}.edu`}
                style={{color:"var(--green)",fontSize:12}}
              >
                admin@{schoolName.toLowerCase().replace(/\s+/g, '')}.edu ✉
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
