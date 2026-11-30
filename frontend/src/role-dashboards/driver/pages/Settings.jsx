import React, { useState } from 'react';
import { Lock, User, Bell, Shield, Info } from 'lucide-react';
import ChangePassword from '../../../components/ChangePassword.jsx';

export default function Settings() {
  const [activeTab, setActiveTab] = useState('password');

  // Get user from sessionStorage
  const user = JSON.parse(
    sessionStorage.getItem("sms_authenticated_user") || "{}"
  );

  return (
    <div className="driver-settings-page">
      {/* Page Header */}
      <section className="platform-page-intro">
        <div>
          <h2>Settings</h2>
          <p>Manage your account preferences and security settings</p>
        </div>
      </section>

      {/* Tabs */}
      <div className="settings-tabs">
        <button
          className={`settings-tab ${activeTab === 'password' ? 'active' : ''}`}
          onClick={() => setActiveTab('password')}
        >
          <Lock size={18} />
          Password
        </button>
        <button
          className={`settings-tab ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <User size={18} />
          Profile
        </button>
        <button
          className={`settings-tab ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => setActiveTab('notifications')}
        >
          <Bell size={18} />
          Notifications
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'password' && (
        <div className="settings-content">
          <ChangePassword mandatory={false} />
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="settings-content">
          <div className="superadmin-panel">
            <div className="superadmin-section-title">
              <div>
                <h2><User size={19} /> Profile Information</h2>
                <p>Your account details</p>
              </div>
            </div>
            <div className="profile-info-grid">
              <div className="profile-info-item">
                <label>Full Name</label>
                <div className="profile-info-value">
                  {user.firstName} {user.lastName}
                </div>
              </div>
              <div className="profile-info-item">
                <label>Email</label>
                <div className="profile-info-value">{user.email}</div>
              </div>
              <div className="profile-info-item">
                <label>Username</label>
                <div className="profile-info-value">{user.username}</div>
              </div>
              <div className="profile-info-item">
                <label>Role</label>
                <div className="profile-info-value">
                  <span className="badge badge-green">{user.role}</span>
                </div>
              </div>
            </div>
            <div className="info-banner">
              <Info size={18} />
              <span>
                To update your profile information, please contact your school administrator.
              </span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="settings-content">
          <div className="superadmin-panel">
            <div className="superadmin-section-title">
              <div>
                <h2><Bell size={19} /> Notification Preferences</h2>
                <p>Manage how you receive updates</p>
              </div>
            </div>
            <div className="notification-settings">
              <div className="notification-item">
                <div>
                  <strong>Trip Notifications</strong>
                  <small>Receive alerts about trip status and updates</small>
                </div>
                <label className="toggle-switch">
                  <input type="checkbox" defaultChecked />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="notification-item">
                <div>
                  <strong>Student Updates</strong>
                  <small>Get notified about student pickups and dropoffs</small>
                </div>
                <label className="toggle-switch">
                  <input type="checkbox" defaultChecked />
                  <span className="toggle-slider"></span>
                </label>
              </div>
              <div className="notification-item">
                <div>
                  <strong>System Alerts</strong>
                  <small>Important system messages and announcements</small>
                </div>
                <label className="toggle-switch">
                  <input type="checkbox" defaultChecked />
                  <span className="toggle-slider"></span>
                </label>
              </div>
            </div>
            <div className="info-banner">
              <Info size={18} />
              <span>
                Notification preferences are coming soon. These settings are currently for display purposes only.
              </span>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .driver-settings-page {
          max-width: 800px;
          margin: 0 auto;
        }

        .settings-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 24px;
          border-bottom: 2px solid #e1e9e4;
          overflow-x: auto;
        }

        .settings-tab {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 20px;
          background: none;
          border: none;
          border-bottom: 3px solid transparent;
          font-size: 14px;
          font-weight: 600;
          color: #6d7c75;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }

        .settings-tab:hover {
          color: #2d8e6a;
          background: rgba(45, 142, 106, 0.05);
        }

        .settings-tab.active {
          color: #2d8e6a;
          border-bottom-color: #2d8e6a;
        }

        .settings-content {
          margin-top: 24px;
        }

        .profile-info-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
          margin-bottom: 20px;
        }

        .profile-info-item {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .profile-info-item label {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #6d7c75;
        }

        .profile-info-value {
          font-size: 14px;
          font-weight: 500;
          color: #18352b;
        }

        .info-banner {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: #dbeafe;
          color: #1e40af;
          border-radius: 8px;
          font-size: 13px;
          margin-top: 20px;
        }

        .notification-settings {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-bottom: 20px;
        }

        .notification-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          background: #f9fafb;
          border-radius: 10px;
          border: 1px solid #e5e7eb;
        }

        .notification-item strong {
          display: block;
          font-size: 14px;
          font-weight: 600;
          color: #18352b;
          margin-bottom: 4px;
        }

        .notification-item small {
          display: block;
          font-size: 12px;
          color: #6d7c75;
        }

        .toggle-switch {
          position: relative;
          display: inline-block;
          width: 48px;
          height: 26px;
        }

        .toggle-switch input {
          opacity: 0;
          width: 0;
          height: 0;
        }

        .toggle-slider {
          position: absolute;
          cursor: pointer;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: #cbd5e1;
          transition: 0.3s;
          border-radius: 34px;
        }

        .toggle-slider:before {
          position: absolute;
          content: "";
          height: 20px;
          width: 20px;
          left: 3px;
          bottom: 3px;
          background-color: white;
          transition: 0.3s;
          border-radius: 50%;
        }

        .toggle-switch input:checked + .toggle-slider {
          background-color: #2d8e6a;
        }

        .toggle-switch input:checked + .toggle-slider:before {
          transform: translateX(22px);
        }

        @media (max-width: 768px) {
          .profile-info-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
