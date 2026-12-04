import React, { useState, useEffect } from 'react'
import { Download, Award, BarChart2 } from 'lucide-react'
import { useSchoolInfo } from '../../hooks/useSchoolInfo.js'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'

export default function ResultsReportCards() {
  const { schoolName } = useSchoolInfo()
  const { selectedStudentIds, children } = useSelectedStudents()
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedTerm, setSelectedTerm] = useState('all')
  const [selectedYear, setSelectedYear] = useState('all')

  const selectedStudent = children.find(child => selectedStudentIds.includes(child.id))

  // Load results data
  useEffect(() => {
    const loadResults = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await apiGet('/results')
        const allResults = response.data || []
        
        // Filter results for selected student if one is selected
        const filteredResults = selectedStudent 
          ? allResults.filter(r => r.studentId === selectedStudent.id)
          : allResults
        
        setResults(filteredResults)
      } catch (err) {
        console.error('Error loading results:', err)
        setError(err.message || 'Failed to load results')
      } finally {
        setLoading(false)
      }
    }

    loadResults()
  }, [selectedStudent])

  // Get unique academic years and terms
  const academicYears = [...new Set(results.map(r => r.academicYear))].sort().reverse()
  const terms = [...new Set(results.map(r => r.term))].sort()

  // Set default year and term if not set
  useEffect(() => {
    if (academicYears.length > 0 && selectedYear === 'all') {
      setSelectedYear(academicYears[0])
    }
  }, [academicYears])

  // Filter results by term and year
  const filteredResults = results.filter(r => {
    const yearMatch = selectedYear === 'all' || r.academicYear === selectedYear
    const termMatch = selectedTerm === 'all' || r.term === selectedTerm
    return yearMatch && termMatch
  })

  // Group results by subject
  const resultsBySubject = filteredResults.reduce((acc, result) => {
    const subjectId = result.subject.id
    if (!acc[subjectId]) {
      acc[subjectId] = {
        subject: result.subject,
        results: []
      }
    }
    acc[subjectId].results.push(result)
    return acc
  }, {})

  // Calculate statistics
  const totalSubjects = Object.keys(resultsBySubject).length
  const averageScore = filteredResults.length > 0
    ? Math.round(filteredResults.reduce((sum, r) => sum + r.totalMarks, 0) / filteredResults.length)
    : 0

  // Grade distribution
  const gradeDistribution = filteredResults.reduce((acc, r) => {
    acc[r.grade] = (acc[r.grade] || 0) + 1
    return acc
  }, {})

  const sortedGrades = Object.entries(gradeDistribution).sort(([a], [b]) => a.localeCompare(b))

  // Get overall grade (most common grade)
  const overallGrade = sortedGrades.length > 0 
    ? sortedGrades.reduce((a, b) => a[1] > b[1] ? a : b)[0]
    : 'N/A'

  // Count passed subjects (assuming any grade is passing for now)
  const passedSubjects = totalSubjects

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Exams & Results</a>
        <span>›</span>
        <span>Results & Report Cards</span>
      </div>
      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <h1 className="page-title">Results & Report Cards</h1>
          <p className="page-subtitle">
            Official term results and progress reports for{' '}
            <strong>
              {selectedStudent 
                ? `${selectedStudent.name} (Grade ${selectedStudent.grade}-${selectedStudent.section}, Roll ${selectedStudent.rollNumber})`
                : 'your child'
              }
            </strong>.
          </p>
        </div>
        <div className="flex gap-10">
          <button className="btn btn-secondary btn-sm"><Download size={14} /> Download Report Card (PDF)</button>
        </div>
      </div>

      {/* Filters */}
      {!loading && academicYears.length > 0 && (
        <div className="flex gap-10 mb-16" style={{ padding: '12px 16px', background: 'var(--border-light)', borderRadius: 8 }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
              Academic Year
            </label>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)}
              style={{ 
                width: '100%', 
                padding: '6px 10px', 
                border: '1px solid var(--border)', 
                borderRadius: 6,
                fontSize: 13,
                background: 'var(--white)'
              }}
            >
              <option value="all">All Years</option>
              {academicYears.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
              Term
            </label>
            <select 
              value={selectedTerm} 
              onChange={(e) => setSelectedTerm(e.target.value)}
              style={{ 
                width: '100%', 
                padding: '6px 10px', 
                border: '1px solid var(--border)', 
                borderRadius: 6,
                fontSize: 13,
                background: 'var(--white)'
              }}
            >
              <option value="all">All Terms</option>
              {terms.map(term => (
                <option key={term} value={term}>{term}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Top Statistics */}
      <div className="grid grid-4 mb-20">
        {[
          { 
            label: 'AVERAGE SCORE', 
            value: loading ? '...' : `${averageScore}%`, 
            sub: filteredResults.length > 0 ? `${filteredResults.length} results` : 'No data',
            color: 'var(--primary)' 
          },
          { 
            label: 'SUBJECTS', 
            value: loading ? '...' : totalSubjects, 
            sub: `${passedSubjects} evaluated`, 
            color: '#3b82f6' 
          },
          { 
            label: 'SUBJECTS CLEARED', 
            value: loading ? '...' : `${passedSubjects}/${totalSubjects}`, 
            sub: totalSubjects === passedSubjects ? 'All Passed' : 'In Progress', 
            color: '#22c55e' 
          },
          { 
            label: 'OVERALL GRADE', 
            value: loading ? '...' : overallGrade, 
            sub: overallGrade === 'N/A' ? 'No data' : 'Most frequent', 
            color: '#8b5cf6' 
          },
        ].map((s, i) => (
          <div key={i} className="stat-card" style={{ borderTop: `3px solid ${s.color}`, textAlign: 'center' }}>
            <div className="stat-label" style={{ justifyContent: 'center' }}>{s.label}</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="card mb-20">
          <div className="card-body" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading results...
          </div>
        </div>
      ) : error ? (
        <div className="card mb-20">
          <div className="card-body" style={{ padding: 40, textAlign: 'center', color: 'var(--red)' }}>
            Error: {error}
          </div>
        </div>
      ) : filteredResults.length === 0 ? (
        <div className="card mb-20">
          <div className="card-body" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            No results available for the selected filters. Results will appear here once published by teachers.
          </div>
        </div>
      ) : (
        <>
          {/* Results Table */}
          <div className="card mb-20">
            <div className="card-header">
              <div className="card-title">Subject Performance</div>
              <div className="flex gap-10">
                <span className="tag tag-blue" style={{ fontSize: 11 }}>
                  {selectedYear !== 'all' ? selectedYear : 'All Years'}
                </span>
                {selectedTerm !== 'all' && (
                  <span className="tag tag-green" style={{ fontSize: 11 }}>
                    {selectedTerm}
                  </span>
                )}
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>SUBJECT</th>
                    <th>CODE</th>
                    <th>EXAM TYPE</th>
                    <th>THEORY</th>
                    <th>INTERNAL</th>
                    <th>TOTAL MARKS</th>
                    <th>GRADE</th>
                    <th>TERM</th>
                    <th>PROGRESS</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(resultsBySubject).map((subjectData, i) => {
                    // Show all results for this subject
                    return subjectData.results.map((result, j) => {
                      const percentage = result.totalMarks
                      
                      return (
                        <tr key={`${i}-${j}`}>
                          <td style={{ fontWeight: 700, fontSize: 14 }}>{result.subject.name}</td>
                          <td>
                            <span className="tag tag-gray" style={{ fontSize: 11 }}>
                              {result.subject.code || 'N/A'}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{result.examType}</td>
                          <td style={{ fontSize: 14, fontWeight: 600 }}>{result.theoryMarks}</td>
                          <td style={{ fontSize: 14, fontWeight: 600 }}>{result.internalMarks}</td>
                          <td style={{ fontSize: 15, fontWeight: 800, color: 'var(--primary)' }}>
                            {result.totalMarks}
                          </td>
                          <td>
                            <span className={`tag ${
                              result.grade.startsWith('A') ? 'tag-green' : 
                              result.grade.startsWith('B') ? 'tag-blue' :
                              result.grade.startsWith('C') ? 'tag-orange' :
                              'tag-gray'
                            }`} style={{ fontSize: 11 }}>
                              {result.grade}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {result.term}
                          </td>
                          <td style={{ minWidth: 120 }}>
                            <div className="progress-bar">
                              <div 
                                className="progress-fill green" 
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Cards */}
          <div className="grid grid-2">
            {/* Grade Distribution */}
            <div className="card">
              <div className="card-header"><div className="card-title">Grade Distribution</div></div>
              <div className="card-body">
                {sortedGrades.length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                    No grade data available
                  </div>
                ) : (
                  sortedGrades.map(([grade, count], i) => (
                    <div key={i} style={{ marginBottom: 16 }}>
                      <div className="flex items-center justify-between mb-4">
                        <span style={{ fontWeight: 700, fontSize: 15 }}>Grade {grade}</span>
                        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                          {count} {count === 1 ? 'Result' : 'Results'}
                        </span>
                      </div>
                      <div className="progress-bar" style={{ height: 10 }}>
                        <div 
                          className="progress-fill green" 
                          style={{ width: `${(count / filteredResults.length) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Remarks Section */}
            <div className="card">
              <div className="card-header"><div className="card-title">Recent Remarks</div></div>
              <div className="card-body">
                {filteredResults.filter(r => r.remarks).length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                    No remarks available
                  </div>
                ) : (
                  filteredResults
                    .filter(r => r.remarks)
                    .slice(0, 3)
                    .map((result, i) => (
                      <div 
                        key={i} 
                        style={{ 
                          marginBottom: 16, 
                          paddingBottom: 16, 
                          borderBottom: i < 2 ? '1px solid var(--border-light)' : 'none' 
                        }}
                      >
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                          {result.subject.name} • {result.term}
                        </div>
                        <div style={{ fontSize: 14, fontStyle: 'italic', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                          "{result.remarks}"
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                          Grade: {result.grade} • {result.examType}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
