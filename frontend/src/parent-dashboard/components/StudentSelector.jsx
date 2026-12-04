import React, { useState, useEffect } from 'react';
import { Users, CheckCircle, Circle, AlertCircle } from 'lucide-react';
import { useSelectedStudents } from '../ParentDashboardApp.jsx';

/**
 * Student Selector Component
 * Allows parents to select which child(ren)'s information to view
 */
export default function StudentSelector() {
  const { children, loading, selectedStudentIds, setSelectedStudentIds } = useSelectedStudents()
  const [error, setError] = useState('')

  const toggleStudent = (studentId) => {
    let newSelection;
    
    if (selectedStudentIds.includes(studentId)) {
      // Deselect - but ensure at least one remains selected
      newSelection = selectedStudentIds.filter(id => id !== studentId);
      if (newSelection.length === 0) {
        // Don't allow deselecting the last one
        return;
      }
    } else {
      // Select
      newSelection = [...selectedStudentIds, studentId];
    }
    
    setSelectedStudentIds(newSelection);
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <div style={styles.headerContent}>
            <div className="skeleton-loading" style={{ width: 20, height: 20, borderRadius: '50%' }}></div>
            <div style={{ flex: 1 }}>
              <div className="skeleton-loading skeleton-line-title" style={{ marginBottom: 8 }}></div>
              <div className="skeleton-loading skeleton-line-subtitle"></div>
            </div>
          </div>
          <div className="skeleton-loading" style={{ width: 100, height: 24, borderRadius: 20 }}></div>
        </div>
        
        <div style={styles.studentGrid}>
          {[1, 2].map((i) => (
            <div key={i} style={styles.studentCard}>
              <div style={styles.checkboxArea}>
                <div className="skeleton-loading" style={{ width: 24, height: 24, borderRadius: '50%' }}></div>
              </div>
              <div style={styles.studentInfo}>
                <div style={styles.studentHeader}>
                  <div className="skeleton-loading" style={{ width: 120, height: 16, borderRadius: 4 }}></div>
                  <div className="skeleton-loading" style={{ width: 80, height: 20, borderRadius: 6 }}></div>
                </div>
                <div style={styles.studentDetails}>
                  <div className="skeleton-loading" style={{ width: 100, height: 12, borderRadius: 4 }}></div>
                  <div className="skeleton-loading" style={{ width: 60, height: 12, borderRadius: 4 }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.errorContainer}>
        <AlertCircle size={20} color="#dc2626" />
        <span>{error}</span>
      </div>
    );
  }

  if (children.length === 0) {
    return (
      <div style={styles.emptyContainer}>
        <Users size={32} color="#9ca3af" />
        <p>No children found linked to your account.</p>
        <small>Please contact school administration if this is incorrect.</small>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerContent}>
          <Users size={20} color="#2d8e6a" />
          <div>
            <h3 style={styles.title}>Your Children</h3>
            <p style={styles.subtitle}>
              Select the child(ren) whose information you want to view
            </p>
          </div>
        </div>
        <div style={styles.selectionBadge}>
          {selectedStudentIds.length} of {children.length} selected
        </div>
      </div>

      <div style={styles.studentGrid}>
        {children.map((child) => {
          const isSelected = selectedStudentIds.includes(child.id);
          const hasTransport = child.hasTransport;

          return (
            <div
              key={child.id}
              onClick={() => toggleStudent(child.id)}
              style={{
                ...styles.studentCard,
                ...(isSelected ? styles.studentCardSelected : {}),
              }}
            >
              <div style={styles.checkboxArea}>
                {isSelected ? (
                  <CheckCircle size={24} color="#2d8e6a" fill="#d1fae5" />
                ) : (
                  <Circle size={24} color="#d1d5db" />
                )}
              </div>

              <div style={styles.studentInfo}>
                <div style={styles.studentHeader}>
                  <h4 style={styles.studentName}>{child.name}</h4>
                  {hasTransport ? (
                    <span style={styles.transportBadgeYes}>
                      ✓ Transport
                    </span>
                  ) : (
                    <span style={styles.transportBadgeNo}>
                      No Transport
                    </span>
                  )}
                </div>

                <div style={styles.studentDetails}>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Class:</span>
                    <span style={styles.detailValue}>
                      {child.grade} - {child.section}
                    </span>
                  </div>
                  <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>Roll:</span>
                    <span style={styles.detailValue}>{child.rollNumber}</span>
                  </div>
                </div>

                {hasTransport && child.transportAssignment && (
                  <div style={styles.transportPreview}>
                    <span style={styles.transportIcon}>🚌</span>
                    <span style={styles.transportText}>
                      {child.transportAssignment.route?.routeName || 'Route assigned'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {children.length > 1 && (
        <div style={styles.infoNote}>
          <AlertCircle size={16} color="#2563eb" />
          <span>
            You can select multiple children to view their information simultaneously.
            Click on any card to select or deselect.
          </span>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    background: '#ffffff',
    borderRadius: '12px',
    border: '1px solid #e1e9e4',
    padding: '20px',
    marginBottom: '24px',
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    padding: '40px 20px',
    color: '#6d7c75',
  },
  spinner: {
    width: '20px',
    height: '20px',
    border: '3px solid #e1e9e4',
    borderTop: '3px solid #2d8e6a',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  errorContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
    background: '#fee2e2',
    color: '#dc2626',
    borderRadius: '10px',
    marginBottom: '24px',
  },
  emptyContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    textAlign: 'center',
    color: '#6d7c75',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '20px',
    flexWrap: 'wrap',
    gap: '12px',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  title: {
    fontSize: '17px',
    fontWeight: '700',
    color: '#18352b',
    marginBottom: '4px',
  },
  subtitle: {
    fontSize: '13px',
    color: '#6d7c75',
    margin: 0,
  },
  selectionBadge: {
    padding: '6px 14px',
    background: '#d1fae5',
    color: '#065f46',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
  },
  studentGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '16px',
    marginBottom: '16px',
  },
  studentCard: {
    display: 'flex',
    gap: '14px',
    padding: '16px',
    border: '2px solid #e5e7eb',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    background: '#ffffff',
  },
  studentCardSelected: {
    borderColor: '#2d8e6a',
    background: '#f9fafb',
    boxShadow: '0 2px 8px rgba(45, 142, 106, 0.1)',
  },
  checkboxArea: {
    display: 'flex',
    alignItems: 'flex-start',
    paddingTop: '2px',
  },
  studentInfo: {
    flex: 1,
    minWidth: 0,
  },
  studentHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '10px',
    flexWrap: 'wrap',
  },
  studentName: {
    fontSize: '15px',
    fontWeight: '700',
    color: '#18352b',
    margin: 0,
  },
  transportBadgeYes: {
    padding: '3px 8px',
    background: '#d1fae5',
    color: '#065f46',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: '600',
    whiteSpace: 'nowrap',
  },
  transportBadgeNo: {
    padding: '3px 8px',
    background: '#f3f4f6',
    color: '#6b7280',
    borderRadius: '6px',
    fontSize: '11px',
    fontWeight: '600',
    whiteSpace: 'nowrap',
  },
  studentDetails: {
    display: 'flex',
    gap: '16px',
    marginBottom: '10px',
    flexWrap: 'wrap',
  },
  detailItem: {
    display: 'flex',
    gap: '6px',
    fontSize: '13px',
  },
  detailLabel: {
    color: '#6d7c75',
    fontWeight: '500',
  },
  detailValue: {
    color: '#18352b',
    fontWeight: '600',
  },
  transportPreview: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 10px',
    background: '#eff6ff',
    borderRadius: '8px',
    marginTop: '8px',
  },
  transportIcon: {
    fontSize: '16px',
  },
  transportText: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#1e40af',
  },
  infoNote: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 14px',
    background: '#eff6ff',
    color: '#1e40af',
    borderRadius: '8px',
    fontSize: '12px',
    marginTop: '16px',
  },
};

// Add keyframes for spinner animation
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);
