import React, { useState, useEffect } from 'react';
import { Menu, Bell, UserPlus, LogOut } from 'lucide-react';
import AddPrincipalModal from './AddPrincipalModal';
import { clearApiSession, apiGet } from '../../../api';

export default function Topbar({ onMenuToggle }) {
  const [showPrincipalModal, setShowPrincipalModal] = useState(false);
  const [schoolName, setSchoolName] = useState('School');
  const [academicYear, setAcademicYear] = useState('2024-25');

  useEffect(() => {
    apiGet('/management/dashboard/statistics')
      .then((response) => {
        if (response.data?.school) {
          setSchoolName(response.data.school.name);
        }
        if (response.data?.academic) {
          setAcademicYear(response.data.academic.academicYear);
        }
      })
      .catch(() => {
        // Use defaults if fetch fails
      });
  }, []);

  const handleSignOut = () => {
    clearApiSession();
    window.location.reload();
  };

  return (
    <header className="topbar">
      <button className="mobile-menu-btn" onClick={onMenuToggle} aria-label="Toggle menu">
        <Menu size={20} />
      </button>

      <div className="topbar-logo">
        <div className="logo-icon">🌿</div>
        <div>
          <div>{schoolName}</div>
          <div className="logo-sub">Management Portal</div>
        </div>
      </div>

      <div className="topbar-module">
        <div className="module-title">Institutional Management Office</div>
        <div className="module-sub">Central Administration &amp; Governance</div>
      </div>

      <div className="topbar-badges">
        <span className="badge badge-blue">AY {academicYear}</span>
        <span className="badge badge-green">🏫 Main Campus</span>
      </div>

      <div className="topbar-spacer" />

      <div className="topbar-actions">
        <button className="btn btn-primary btn-sm" onClick={() => setShowPrincipalModal(true)}>
          <UserPlus size={14} />
          <span>Add Principal</span>
        </button>
        <button style={{ background: 'none', border: 'none', cursor: 'pointer', position: 'relative', padding: '4px' }}>
          <Bell size={18} color="var(--gray-600)" />
          <span style={{
            position: 'absolute', top: 0, right: 0,
            width: 8, height: 8, background: 'var(--danger)',
            borderRadius: '50%', border: '2px solid #fff'
          }} />
        </button>
        <div className="topbar-user">
          <div className="avatar avatar-blue">MD</div>
          <div className="user-info">
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-800)' }}>Management</div>
            <div style={{ fontSize: 10, color: 'var(--gray-500)' }}>Director</div>
          </div>
          <button
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
            onClick={handleSignOut}
            title="Sign Out"
          >
            <LogOut size={14} color="var(--gray-400)" />
          </button>
        </div>
      </div>

      <AddPrincipalModal
        isOpen={showPrincipalModal}
        onClose={() => setShowPrincipalModal(false)}
        onSuccess={(principal) => {
          console.log('Principal created:', principal);
        }}
      />
    </header>
  );
}
