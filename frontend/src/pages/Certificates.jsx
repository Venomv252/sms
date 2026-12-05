import React, { useState, useEffect } from "react";
import { AlertCircle, Award } from "lucide-react";
import { apiGet } from "../api.js";

export default function Certificates({ showToast }) {
  const [activeTab, setActiveTab] = useState("All Certificates");
  const tabs = ["All Certificates", "Academic Honors", "Co-Curricular", "Institutional Documents"];
  
  const [certificates, setCertificates] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const studentRes = await apiGet("/students/me");
        const studentData = studentRes.data || studentRes;
        
        setCertificates(studentData.certificates || []);
        setStudent(studentData);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load certificates:", err);
        setError(err.message || "Failed to load certificates data");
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
          <p>Loading certificates...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="breadcrumb">ASSESSMENTS & RECORDS • CERTIFICATES & ACCREDITATIONS</div>
        <h1 className="page-title">Certificates & Student Honors Portfolio</h1>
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

  const studentName = student?.user 
    ? `${student.user.firstName} ${student.user.lastName}`
    : "Student";
  
  const gradeSection = student 
    ? `Grade ${student.grade}-${student.section}`
    : "Your Class";

  // Categorize certificates
  const categorizedCerts = {
    academic: certificates.filter(c => 
      c.title?.toLowerCase().includes('academic') ||
      c.title?.toLowerCase().includes('scholar') ||
      c.title?.toLowerCase().includes('merit') ||
      c.title?.toLowerCase().includes('olympiad') ||
      c.title?.toLowerCase().includes('science') ||
      c.title?.toLowerCase().includes('math')
    ),
    coCurricular: certificates.filter(c => 
      c.title?.toLowerCase().includes('sports') ||
      c.title?.toLowerCase().includes('athletics') ||
      c.title?.toLowerCase().includes('cultural') ||
      c.title?.toLowerCase().includes('music') ||
      c.title?.toLowerCase().includes('art') ||
      c.title?.toLowerCase().includes('drama') ||
      c.title?.toLowerCase().includes('debate')
    ),
    institutional: certificates.filter(c => 
      c.title?.toLowerCase().includes('bonafide') ||
      c.title?.toLowerCase().includes('conduct') ||
      c.title?.toLowerCase().includes('character') ||
      c.title?.toLowerCase().includes('attendance') ||
      c.title?.toLowerCase().includes('enrollment')
    )
  };

  // Filter based on active tab
  const filteredCerts = activeTab === "All Certificates" 
    ? certificates
    : activeTab === "Academic Honors"
    ? categorizedCerts.academic
    : activeTab === "Co-Curricular"
    ? categorizedCerts.coCurricular
    : categorizedCerts.institutional;

  // Get featured certificate (most recent verified)
  const featuredCert = certificates.find(c => c.verified) || certificates[0];

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="page-container">
      <div className="breadcrumb">ASSESSMENTS & RECORDS &nbsp;›&nbsp; CERTIFICATES & CO-CURRICULAR ACCREDITATIONS</div>
      <div className="page-header-row" style={{flexWrap:"wrap",gap:14}}>
        <div>
          <h1 className="page-title">Certificates & Student Honors Portfolio</h1>
          <p className="page-subtitle">
            Verifiable credentials, merit awards, and institutional documents for {studentName} • {gradeSection}
          </p>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <button 
            className="outline-btn btn" 
            onClick={()=>showToast("Opening request form...")}
          >
            📄 Request New Certificate
          </button>
          <button 
            className="green-button btn" 
            onClick={()=>showToast("Exporting portfolio PDF...")}
          >
            ⬇ Export Digital Portfolio (PDF)
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="cert-stats-grid">
        <div className="cert-stat">
          <span className="cert-stat-icon">✓</span>
          <strong>{certificates.length}</strong>
          <span>Total Certificates</span>
          <small>{certificates.filter(c => c.verified).length} Verified</small>
        </div>
        <div className="cert-stat">
          <span className="cert-stat-icon">⭐</span>
          <strong>
            {categorizedCerts.academic.length}
            <small style={{fontSize:12,fontWeight:400}}> Honors</small>
          </strong>
          <span>Academic Commendations</span>
          <small>Merit & Competition Awards</small>
        </div>
        <div className="cert-stat">
          <span className="cert-stat-icon">🏅</span>
          <strong>{categorizedCerts.coCurricular.length}</strong>
          <span>Co-Curricular Awards</span>
          <small>Sports, Arts & Activities</small>
        </div>
        <div className="cert-stat">
          <span className="cert-stat-icon">✉️</span>
          <strong>
            {categorizedCerts.institutional.length}
            <small style={{fontSize:12,fontWeight:400}}> Docs</small>
          </strong>
          <span>Institutional Records</span>
          <small>Official School Documents</small>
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
            {t}
          </button>
        ))}
      </div>

      <div className="cert-layout">
        {/* Left */}
        <div>
          {certificates.length === 0 ? (
            <div style={{padding:"60px 20px",textAlign:"center",color:"#999"}}>
              <Award size={48} style={{opacity:0.3,marginBottom:"16px"}} />
              <p>No certificates available yet</p>
              <button 
                className="green-button btn" 
                style={{marginTop:"16px"}}
                onClick={()=>showToast("Opening certificate request form...")}
              >
                Request Your First Certificate
              </button>
            </div>
          ) : (
            <>
              {/* Featured card (only if there are certificates) */}
              {featuredCert && activeTab === "All Certificates" && (
                <>
                  <div style={{marginBottom:8,fontWeight:600,fontSize:14}}>
                    🏆 Featured Certificate
                  </div>
                  <div className="cert-featured-card">
                    <div className="cert-school-seal">
                      <div style={{fontSize:9,fontWeight:700,letterSpacing:".05em",marginBottom:4}}>
                        {student?.school?.name?.toUpperCase().substring(0, 15) || "SCHOOL"}
                      </div>
                      <div style={{fontSize:28}}>
                        {featuredCert.verified ? "🏅" : "📜"}
                      </div>
                      <div style={{fontSize:8,marginTop:4,opacity:.8}}>OFFICIAL CERTIFICATE</div>
                      <div style={{fontSize:8,opacity:.7}}>
                        {featuredCert.verified ? "VERIFIED" : "ISSUED"}
                      </div>
                    </div>
                    <div className="cert-featured-info">
                      <div style={{display:"flex",gap:8,marginBottom:8,flexWrap:"wrap"}}>
                        {featuredCert.verified && (
                          <span className="badge-chip gold">Verified</span>
                        )}
                        <span className="badge-chip" style={{background:"rgba(255,255,255,.2)",color:"#fff"}}>
                          {student?.school?.name || "School"}
                        </span>
                      </div>
                      <div style={{fontSize:11,opacity:.7}}>
                        🗓 {formatDate(featuredCert.issueDate)}
                      </div>
                      <h3 style={{fontSize:16,margin:"8px 0",color:"#fff",lineHeight:1.3}}>
                        {featuredCert.title}
                      </h3>
                      <p style={{fontSize:12,opacity:.85,lineHeight:1.6}}>
                        {featuredCert.description || "Official certificate awarded to the student."}
                      </p>
                      {featuredCert.verified && (
                        <div style={{display:"flex",gap:8,marginTop:10,flexWrap:"wrap",alignItems:"center"}}>
                          <span className="badge-chip green" style={{background:"rgba(255,255,255,.15)",color:"#fff"}}>
                            ✓ Verified
                          </span>
                          <span style={{fontSize:11,opacity:.7,fontFamily:"monospace"}}>
                            ID: {featuredCert.id.substring(0, 8)}...
                          </span>
                        </div>
                      )}
                      <div style={{display:"flex",gap:8,marginTop:14,flexWrap:"wrap"}}>
                        {featuredCert.fileUrl && (
                          <button 
                            className="outline-btn btn" 
                            style={{borderColor:"rgba(255,255,255,.4)",color:"#fff",background:"rgba(255,255,255,.15)"}} 
                            onClick={()=>window.open(featuredCert.fileUrl, '_blank')}
                          >
                            ⬇ Download Certificate
                          </button>
                        )}
                        <button 
                          className="outline-btn btn" 
                          style={{borderColor:"rgba(255,255,255,.3)",color:"#fff",background:"rgba(255,255,255,.1)"}} 
                          onClick={()=>showToast("Sharing certificate...")}
                        >
                          ↗ Share Link
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* List of certificates */}
              <div style={{marginTop:18,marginBottom:14,fontWeight:600,fontSize:14}}>
                {activeTab} 
                <span style={{fontSize:12,fontWeight:400,color:"#777",marginLeft:8}}>
                  ({filteredCerts.length} {filteredCerts.length === 1 ? "certificate" : "certificates"})
                </span>
              </div>

              {filteredCerts.length === 0 ? (
                <div style={{padding:"40px 20px",textAlign:"center",color:"#999"}}>
                  <p>No certificates in this category</p>
                </div>
              ) : (
                filteredCerts.map((cert, i)=>{
                  // Skip featured cert in list if it's the first one and we're on All Certificates tab
                  if (activeTab === "All Certificates" && i === 0 && cert.id === featuredCert?.id && certificates.length > 1) {
                    return null;
                  }
                  
                  // Determine icon based on category
                  let icon = "📜";
                  if (cert.title?.toLowerCase().includes('science') || cert.title?.toLowerCase().includes('olympiad')) {
                    icon = "📊";
                  } else if (cert.title?.toLowerCase().includes('sports') || cert.title?.toLowerCase().includes('athletics')) {
                    icon = "🏅";
                  } else if (cert.title?.toLowerCase().includes('cultural') || cert.title?.toLowerCase().includes('music') || cert.title?.toLowerCase().includes('art')) {
                    icon = "🎨";
                  } else if (cert.title?.toLowerCase().includes('debate') || cert.title?.toLowerCase().includes('model un')) {
                    icon = "🌍";
                  }

                  return (
                    <div key={cert.id} className="cert-list-item">
                      <span style={{fontSize:20}}>{icon}</span>
                      <div style={{flex:1}}>
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                          <strong style={{fontSize:13}}>{cert.title}</strong>
                          {cert.verified && (
                            <span className="badge-chip green" style={{fontSize:10}}>✓ Verified</span>
                          )}
                        </div>
                        <p style={{fontSize:11,color:"#777",marginTop:2}}>
                          Issued: {formatDate(cert.issueDate)}
                        </p>
                        {cert.description && (
                          <p style={{fontSize:11,color:"#555",marginTop:4,lineHeight:1.5}}>
                            {cert.description}
                          </p>
                        )}
                      </div>
                      <div style={{display:"flex",gap:8}}>
                        <button 
                          className="outline-btn btn" 
                          style={{fontSize:12}} 
                          onClick={()=>showToast(`Viewing ${cert.title}...`)}
                        >
                          View
                        </button>
                        {cert.fileUrl && (
                          <button 
                            className="outline-btn btn" 
                            style={{fontSize:12}} 
                            onClick={()=>window.open(cert.fileUrl, '_blank')}
                          >
                            ⬇
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>

        {/* Right */}
        <div>
          <div className="panel" style={{marginBottom:14}}>
            <div style={{display:"flex",gap:8,marginBottom:6,flexWrap:"wrap"}}>
              <span style={{fontWeight:700,fontSize:13}}>🔐 Digital Verification</span>
              {certificates.some(c => c.verified) && (
                <span className="badge-chip green">Active</span>
              )}
            </div>
            <div style={{
              background:"#f4f4f4",
              borderRadius:10,
              height:120,
              display:"flex",
              alignItems:"center",
              justifyContent:"center",
              margin:"10px 0"
            }}>
              <div style={{textAlign:"center"}}>
                <div style={{
                  display:"grid",
                  gridTemplateColumns:"repeat(6,14px)",
                  gap:2,
                  margin:"0 auto 8px"
                }}>
                  {Array(36).fill(0).map((_,i)=>(
                    <div 
                      key={i} 
                      style={{
                        width:14,
                        height:14,
                        background:Math.random()>0.5?"#087f5b":"transparent",
                        borderRadius:2
                      }}
                    ></div>
                  ))}
                </div>
                <small style={{fontSize:10,color:"#777"}}>QR Code</small>
              </div>
            </div>
            <p style={{fontSize:11,color:"#777"}}>
              Scan to verify authenticity. All certificates can be validated at:
            </p>
            <a 
              href="#" 
              style={{fontSize:11,color:"var(--green)"}}
              onClick={(e)=>{e.preventDefault();showToast("Opening verification portal...")}}
            >
              {student?.school?.name?.toLowerCase().replace(/\s+/g, '')}.edu/verify/
            </a>
          </div>

          <div className="panel" style={{marginBottom:14}}>
            <h3 style={{fontSize:13,marginBottom:12}}>📝 Request New Certificate</h3>
            <p style={{fontSize:12,color:"#777",marginBottom:10}}>
              Request official documents and certificates. Processing time: 2-3 business days.
            </p>
            {[
              "Character & Conduct Certificate",
              "Bonafide Student Certificate", 
              "Transfer Certificate",
              "Transcript / Grade Sheet"
            ].map((certType,i)=>(
              <div 
                key={i} 
                style={{
                  display:"flex",
                  justifyContent:"space-between",
                  alignItems:"center",
                  padding:"8px 0",
                  borderBottom:"1px solid #f0f0f0",
                  fontSize:12
                }}
              >
                <span>{certType}</span>
                <button 
                  className="outline-btn btn" 
                  style={{fontSize:11}} 
                  onClick={()=>showToast(`Requesting ${certType}...`)}
                >
                  Request
                </button>
              </div>
            ))}
          </div>

          <div className="panel">
            <h3 style={{fontSize:13,marginBottom:10}}>📌 Important Notes</h3>
            <ul style={{fontSize:12,color:"#555",lineHeight:1.8,paddingLeft:20}}>
              <li>All certificates are digitally signed and verifiable</li>
              <li>Verified certificates bear official school seal</li>
              <li>Keep digital copies for future reference</li>
              <li>Contact admin for certificate corrections</li>
            </ul>
            <button 
              className="outline-btn btn" 
              style={{marginTop:12,width:"100%",justifyContent:"center"}} 
              onClick={()=>showToast("Opening help center...")}
            >
              Need Help?
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
