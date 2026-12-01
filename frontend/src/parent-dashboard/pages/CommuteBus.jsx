import React from 'react'
import { Users } from 'lucide-react'
import StudentSelector from '../components/StudentSelector.jsx'
import TransportInfo from '../components/TransportInfo.jsx'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'

export default function CommuteBus() {
  const { selectedStudentIds } = useSelectedStudents()

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Operations & Fees</a>
        <span>›</span>
        <span>Bus & Commute Tracker</span>
      </div>

      {/* Student Selection */}
      <StudentSelector />

      {selectedStudentIds.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <Users size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <div style={{ fontSize: '18px', marginBottom: '8px' }}>Select a Child</div>
          <div>Please select a child above to view transport information.</div>
        </div>
      ) : (
        <>
          {/* Transport Information for Selected Students */}
          <TransportInfo selectedStudentIds={selectedStudentIds} />
        </>
      )}
    </div>
  )
}
