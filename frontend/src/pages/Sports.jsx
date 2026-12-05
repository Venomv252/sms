import React, { useState, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { apiGet } from "../api.js";
import { Modal } from "../Layout.jsx";

export default function Sports({ showToast }) {
  const [joinModal, setJoinModal] = useState(null);
  const [activeClub, setActiveClub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sportsData, setSportsData] = useState(null);
  const [availableClubs, setAvailableClubs] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch student's sports data
        const sportsRes = await apiGet("/sports/me");
        const data = sportsRes.data || sportsRes;
        setSportsData(data);

        // Fetch available clubs
        const clubsRes = await apiGet("/sports/clubs/available");
        const clubsData = clubsRes.data || clubsRes;
        setAvailableClubs(clubsData);

        // Fetch upcoming events
        const eventsRes = await apiGet("/sports/events/upcoming");
        const eventsData = eventsRes.data || eventsRes;
        setUpcomingEvents(eventsData);

        setLoading(false);
      } catch (err) {
        console.error("Failed to load sports data:", err);
        setError(err.message || "Failed to load sports data");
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
          <p>Loading sports and clubs...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="breadcrumb">Campus & Community • Sports & Extracurriculars</div>
        <h1 className="page-title">Sports, Clubs & Extra-Curricular Activities</h1>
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

  const clubs = sportsData?.clubMemberships || [];
  const achievements = sportsData?.sportsAchievements || [];
  const totalPoints = sportsData?.totalPoints || 0;

  // Helper function to get role display text
  const getRoleText = (role) => {
    const roleMap = {
      MEMBER: "Member",
      TEAM_LEAD: "Team Lead",
      VICE_CAPTAIN: "Vice Captain",
      CAPTAIN: "Captain",
      COORDINATOR: "Coordinator"
    };
    return roleMap[role] || role;
  };

  // Helper function to get category icon
  const getCategoryIcon = (category) => {
    const iconMap = {
      SPORTS: "⚽",
      ARTS: "🎨",
      MUSIC: "🎵",
      SCIENCE: "🔭",
      TECHNOLOGY: "🤖",
      DEBATE: "🎤",
      LITERATURE: "📚",
      ENVIRONMENT: "🌿",
      COMMUNITY_SERVICE: "🤝",
      OTHER: "⭐"
    };
    return iconMap[category] || "⭐";
  };

  // Helper function to format event date
  const formatEventDate = (dateStr) => {
    const date = new Date(dateStr);
    const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    const day = date.getDate().toString().padStart(2, '0');
    return { month, day };
  };

  // Helper function to format event time
  const formatEventTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  // Helper function to get event color
  const getEventColor = (eventType) => {
    const colorMap = {
      MATCH: "#087f5b",
      TOURNAMENT: "#d63333",
      COMPETITION: "#7048e8",
      EXHIBITION: "#1971c2",
      PERFORMANCE: "#e67700",
      PRACTICE: "#087f5b",
      MEETING: "#1971c2"
    };
    return colorMap[eventType] || "#555";
  };

  // Count qualifiers
  const qualifierCount = achievements.filter(a => a.achievementType === "QUALIFIER").length;
  const nextPractice = upcomingEvents.find(e => e.eventType === "PRACTICE");

  return (
    <div className="page-container">
      <div className="breadcrumb">Campus & Community &nbsp;›&nbsp; Sports & Extracurriculars</div>
      <div className="page-header-row" style={{flexWrap:"wrap",gap:14}}>
        <div>
          <h1 className="page-title">Sports, Clubs & Extra-Curricular Activities</h1>
          <p className="page-subtitle">Track active club memberships, weekly activities, upcoming school tournaments, and your points contribution to the school sports trophy.</p>
          <span className="badge-chip green" style={{marginTop:8,display:"inline-block"}}>TERM B SEASON</span>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <button className="outline-btn btn" onClick={()=>showToast("Opening Sports Standings...")}>🏆 Sports Standings</button>
          <button className="green-button btn" onClick={()=>setJoinModal("new")}>+ Register for New Club</button>
        </div>
      </div>

      {/* Stats */}
      <div className="sports-stats-grid">
        <div className="sports-stat">
          <strong>{clubs.length}</strong>
          <span>ACTIVE ENROLLED CLUBS</span>
          <small>{clubs.map(c => c.club.name.split(' ')[0]).join(', ')}</small>
        </div>
        <div className="sports-stat green">
          <strong>+{totalPoints}<small style={{fontSize:12,fontWeight:400}}>PTS</small></strong>
          <span>SPORTS MERIT</span>
          <small>School Team &nbsp;<span className="badge-chip green">Top Performer</span></small>
        </div>
        <div className="sports-stat">
          <strong>{clubs.length * 2}<small style={{fontSize:12,fontWeight:400}}> Sessions</small></strong>
          <span>WEEKLY DRILLS</span>
          <small>{nextPractice ? `Next: ${nextPractice.club?.name || 'Practice'} ${formatEventTime(nextPractice.eventDate)}` : 'Check schedule'}</small>
        </div>
        <div className="sports-stat">
          <strong>{qualifierCount}<small style={{fontSize:12,fontWeight:400}}> Qualified</small></strong>
          <span>ATHLETIC QUALIFIERS</span>
          <small>{achievements.filter(a => a.achievementType === "QUALIFIER").map(a => a.title.split(' ')[0]).slice(0, 2).join(' & ')}</small>
        </div>
      </div>

      <div className="sports-layout">
        {/* Left */}
        <div>
          {/* My Active Clubs */}
          <div style={{marginBottom:6,fontWeight:700,fontSize:15}}>🛡 My Active Clubs & Roles <span style={{fontSize:12,fontWeight:400,color:"#777"}}>Academic Year 2025</span></div>
          
          {clubs.length === 0 ? (
            <div style={{ padding: "40px", textAlign: "center", background: "#f8f9fa", borderRadius: 12, marginBottom: 20 }}>
              <p style={{ color: "#999", marginBottom: 16 }}>You are not enrolled in any clubs yet.</p>
              <button className="green-button btn" onClick={() => setJoinModal("new")}>
                Browse Available Clubs
              </button>
            </div>
          ) : (
            clubs.map(membership => {
              const club = membership.club;
              const color = getEventColor(club.category === 'SPORTS' ? 'MATCH' : club.category === 'TECHNOLOGY' ? 'MEETING' : 'COMPETITION');
              
              return (
                <div className="sports-club-card" key={club.id} onClick={()=>setActiveClub(membership)}>
                  <div className="sports-club-header">
                    <div className="sports-club-icon">{getCategoryIcon(club.category)}</div>
                    <div style={{flex:1}}>
                      <h3 style={{fontSize:14,color:"#fff"}}>{club.name}</h3>
                      <span style={{background:"rgba(255,255,255,.2)",color:"#fff",borderRadius:6,padding:"2px 8px",fontSize:11,marginTop:4,display:"inline-block"}}>
                        {getRoleText(membership.role)}
                      </span>
                    </div>
                    <span className="badge-chip green" style={{background:"rgba(255,255,255,.2)",color:"#fff",border:"1px solid rgba(255,255,255,.3)"}}>
                      ACTIVE
                    </span>
                  </div>
                  <div className="sports-club-body">
                    <p style={{fontSize:12,color:"#777"}}>{club.description}</p>
                    <div className="sports-club-meta">
                      {club.schedule && <span>📅 {club.schedule}</span>}
                      {club.venue && <span>📍 {club.venue}</span>}
                      {membership.achievements && <span style={{color:"var(--green)",fontWeight:600}}>🏆 {membership.achievements}</span>}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Upcoming Fixtures */}
          <div style={{marginTop:22,marginBottom:10,fontWeight:700,fontSize:15}}>📅 Upcoming Sports Fixtures & Meets
            <button className="link-btn" style={{marginLeft:12}} onClick={()=>showToast("Downloading Calendar.ics...")}>Download Calendar (.ics)</button>
          </div>
          
          {upcomingEvents.length === 0 ? (
            <div style={{ padding: "40px", textAlign: "center", background: "#f8f9fa", borderRadius: 12, marginBottom: 20 }}>
              <p style={{ color: "#999" }}>No upcoming events scheduled</p>
            </div>
          ) : (
            upcomingEvents.slice(0, 5).map(event => {
              const { month, day } = formatEventDate(event.eventDate);
              const color = getEventColor(event.eventType);
              
              return (
                <div key={event.id} className="sports-fixture" style={{borderLeftColor:color}}>
                  <div className="sports-fixture-date-col">
                    <span>{month}</span>
                    <strong>{day}</strong>
                  </div>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6,flexWrap:"wrap"}}>
                      <span className="notes-subject-tag" style={{background:color+"22",color:color,borderColor:color+"44"}}>
                        {event.eventType.replace('_', ' ')}
                      </span>
                      {event.venue && <span style={{fontSize:11,color:"#777"}}>📍 {event.venue}</span>}
                    </div>
                    <h3 style={{fontSize:14}}>{event.title}</h3>
                    <div style={{display:"flex",gap:12,marginTop:6,flexWrap:"wrap"}}>
                      <span style={{fontSize:12,color:"#777"}}>⏰ {formatEventTime(event.eventDate)}</span>
                      <span style={{fontSize:12,color:"var(--green)",fontWeight:600}}>● {event.status}</span>
                      {event.opponent && <span style={{fontSize:12,color:"#555"}}>vs {event.opponent}</span>}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Available Open Clubs */}
          <div style={{marginTop:22,marginBottom:14}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <h2 style={{fontSize:15}}>🌐 Available Open Clubs (Join Now)</h2>
              <span style={{fontSize:12,color:"#777"}}>Enrollment open</span>
            </div>
          </div>
          <div className="open-clubs-grid">
            {availableClubs.length === 0 ? (
              <div style={{ padding: "40px", textAlign: "center", background: "#f8f9fa", borderRadius: 12, gridColumn: "1/-1" }}>
                <p style={{ color: "#999" }}>No clubs available to join at this time</p>
              </div>
            ) : (
              availableClubs.slice(0, 6).map(c => (
                <div className="open-club-card" key={c.id}>
                  <div style={{fontSize:28,marginBottom:8}}>{getCategoryIcon(c.category)}</div>
                  <h3 style={{fontSize:13}}>{c.name}</h3>
                  <p style={{fontSize:12,color:"#777",marginTop:4,flex:1}}>{c.description}</p>
                  {c.maxMembers && (
                    <p style={{fontSize:11,color:"#555",marginTop:8}}>
                      {c.filledSeats} / {c.maxMembers} Seats filled
                    </p>
                  )}
                  <button 
                    className={c.requiresAudition?"outline-btn btn":"green-button btn"} 
                    style={{marginTop:10,width:"100%",justifyContent:"center"}} 
                    onClick={()=>{
                      setJoinModal(c.name);
                      showToast(c.requiresAudition?`Requesting audition for ${c.name}...`:`Applying for ${c.name}...`);
                    }}
                  >
                    {c.requiresAudition?"Request Audition":"Apply for Seat"}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right */}
        <div>
          {/* Sports Merit Breakdown */}
          <div className="panel" style={{marginBottom:14}}>
            <div className="panel-heading compact"><h2 style={{fontSize:13}}>🏆 SPORTS MERIT POINTS</h2></div>
            <div style={{fontWeight:700,fontSize:14,marginBottom:12}}>Total Points: {totalPoints}</div>
            
            {achievements.length === 0 ? (
              <p style={{ fontSize: 12, color: "#999", padding: "20px 0", textAlign: "center" }}>
                No achievements yet
              </p>
            ) : (
              <div>
                {achievements.slice(0, 5).map(achievement => (
                  <div key={achievement.id} style={{marginBottom:12,paddingBottom:12,borderBottom:"1px solid #eee"}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                      <strong style={{fontSize:12}}>{achievement.title}</strong>
                      <span style={{fontSize:12,color:"var(--green)",fontWeight:600}}>+{achievement.points} pts</span>
                    </div>
                    {achievement.description && (
                      <p style={{fontSize:11,color:"#777"}}>{achievement.description}</p>
                    )}
                    <span style={{fontSize:10,color:"#999"}}>
                      {new Date(achievement.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
            
            {achievements.length > 0 && (
              <div style={{marginTop:12}}>
                <div style={{fontSize:11,color:"#777",marginBottom:4}}>Achievement Distribution</div>
                {[
                  { type: "MATCH_WIN", label: "Match Wins", color: "#087f5b" },
                  { type: "TOURNAMENT", label: "Tournaments", color: "#1971c2" },
                  { type: "QUALIFIER", label: "Qualifiers", color: "#e67700" },
                  { type: "PARTICIPATION", label: "Participation", color: "#7048e8" }
                ].map(({ type, label, color }) => {
                  const count = achievements.filter(a => a.achievementType === type).length;
                  const pts = achievements.filter(a => a.achievementType === type).reduce((sum, a) => sum + a.points, 0);
                  
                  if (count === 0) return null;
                  
                  return (
                    <div key={type} style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:2}}>
                      <span><span style={{color}}>■</span> {label} ({count})</span>
                      <strong>{pts}</strong>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="panel" style={{marginBottom:14}}>
            <h3 style={{fontSize:13,marginBottom:12}}>⚡ Quick Actions</h3>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              <button 
                className="green-button btn" 
                style={{width:"100%",justifyContent:"center"}} 
                onClick={()=>setJoinModal("new")}
              >
                + Join New Club
              </button>
              <button 
                className="outline-btn btn" 
                style={{width:"100%",justifyContent:"center"}} 
                onClick={()=>showToast("Opening event calendar...")}
              >
                📅 View Full Calendar
              </button>
              <button 
                className="outline-btn btn" 
                style={{width:"100%",justifyContent:"center"}} 
                onClick={()=>showToast("Downloading achievements report...")}
              >
                📊 Download Report
              </button>
            </div>
          </div>

          {/* Important Information */}
          <div className="panel" style={{background:"#f0fff8"}}>
            <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:8}}>
              <span>🏟</span>
              <div>
                <strong style={{fontSize:13}}>SPORTS PARTICIPATION</strong>
                <p style={{fontSize:11,color:"#777"}}>Guidelines & Requirements</p>
              </div>
            </div>
            <p style={{fontSize:12,color:"#555",lineHeight:1.6}}>
              • Regular attendance is mandatory for all club activities<br/>
              • Sports kit and equipment must be properly maintained<br/>
              • Parental consent required for inter-school competitions<br/>
              • Merit points contribute to house championships
            </p>
            <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:12}}>
              <button 
                className="outline-btn btn" 
                style={{justifyContent:"center"}} 
                onClick={()=>showToast("Downloading sports pass...")}
              >
                ⬇ Download Sports Pass
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Club Detail Modal */}
      {activeClub && (
        <div className="modal-overlay" onClick={()=>setActiveClub(null)}>
          <div className="modal-box" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <h2>{activeClub.club.name}</h2>
              <button className="modal-close" onClick={()=>setActiveClub(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p><strong>Role:</strong> {getRoleText(activeClub.role)}</p>
              <p><strong>Category:</strong> {activeClub.club.category.replace('_', ' ')}</p>
              {activeClub.club.schedule && <p><strong>Schedule:</strong> {activeClub.club.schedule}</p>}
              {activeClub.club.venue && <p><strong>Venue:</strong> {activeClub.club.venue}</p>}
              {activeClub.achievements && <p><strong>Achievements:</strong> {activeClub.achievements}</p>}
              <p><strong>Description:</strong> {activeClub.club.description}</p>
              <div className="modal-actions">
                <button className="modal-btn-secondary" onClick={()=>setActiveClub(null)}>Close</button>
                <button className="modal-btn-primary" onClick={()=>{setActiveClub(null);showToast("✓ Event reminder set!");}}>Set Reminder</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
