import React, { useState, useEffect } from 'react'
import { Download, BarChart2, TrendingUp, BookOpen, Award, Loader } from 'lucide-react'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'

const subjectColors = [
  'var(--primary)',
  '#3b82f6',
  '#8b5cf6',
  '#f97316',
  '#10b981',
  '#eab308',
  '#ec4899',
  '#14b8a6',
]

export default function Performance() {
  const { selectedStudentIds, children } = useSelectedStudents()
  const [results, setResults] = useState([])
  const [subjects, setSubjects] = useState([])
  const [stats, setStats] = useState({ gpa: 0, rank: 'N/A', credits: 'N/A', assessments: 0 })
  const [loading, setLoading] = useState(false)

  const selectedChild = children.find(child => child.id === selectedStudentIds[0])

  useEffect(() => {
    if (selectedStudentIds.length > 0) {
      loadResults()
    }
  }, [selectedStudentIds])

  const loadResults = async () => {
    setLoading(true)
    try {
      const response = await apiGet('/api/results')
      const allResults = response.data || []
      
      // Filter results for selected student
      const studentResults = allResults.filter(r => r.studentId === selectedStudentIds[0])
      setResults(studentResults)
      
      // Process subject-wise data
      const subjectMap = new Map()
      
      studentResults.forEach(result => {
        const subjectName = result.subject?.name || 'Unknown Subject'
        
        if (!subjectMap.has(subjectName)) {
          subjectMap.set(subjectName, {
            name: subjectName,
            code: result.subject?.code || '',
            grades: [],
            exams: []
          })
        }
        
        const subjectData = subjectMap.get(subjectName)
        subjectData.grades.push(result.grade)
        subjectData.exams.push({
          type: result.examType,
          theory: result.theoryMarks,
          internal: result.internalMarks,
          total: result.totalMarks,
          grade: result.grade,
          remarks: result.remarks,
          term: result.term,
          date: result.createdAt
        })
      })
      
      // Calculate subject stats
      const processedSubjects = Array.from(subjectMap.entries()).map(([name, data], index) => {
        const totalMarks = data.exams.reduce((sum, exam) => sum + exam.theory + exam.internal, 0)
        const maxMarks = data.exams.reduce((sum, exam) => sum + exam.total, 0)
        const overall = maxMarks > 0 ? Math.round((totalMarks / maxMarks) * 100) : 0
        
        // Get most recent grade
        const latestGrade = data.grades[data.grades.length - 1] || 'N/A'
        
        return {
          name,
          code: data.code,
          grade: latestGrade,
          overall,
          exams: data.exams.length,
          color: subjectColors[index % subjectColors.length],
          examDetails: data.exams
        }
      })
      
      setSubjects(processedSubjects)
      
      // Calculate overall stats
      if (processedSubjects.length > 0) {
        const avgScore = processedSubjects.reduce((sum, s) => sum + s.overall, 0) / processedSubjects.length
        const totalExams = studentResults.length
        
        setStats({
          gpa: avgScore.toFixed(1),
          rank: 'N/A', // Backend doesn't provide rank
          credits: `${processedSubjects.length} subjects`,
          assessments: totalExams
        })
      }
      
    } catch (error) {
      console.error('Error loading results:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Academics & Progress</a>
        <span>›</span>
        <span>Performance (Subject-wise)</span>
      </div>
      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <h1 className="page-title">Subject-wise Performance & Gradebook</h1>
          <div className="flex items-center gap-10 mt-6">
            <span className="tag tag-green">● SYNC ENABLED</span>
            <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Continuous student evaluation, formative and summative assessments for{' '}
              <strong>{selectedChild ? `${selectedChild.firstName} ${selectedChild.lastName} (Grade ${selectedChild.grade}-${selectedChild.section})` : 'Student'}</strong>
            </span>
          </div>
        </div>
        <div className="flex gap-10">
          <button className="btn btn-secondary btn-sm"><BarChart2 size={14} /> Compare with Class Average</button>
          <button className="btn btn-primary btn-sm"><Download size={14} /> Download Gradebook (PDF)</button>
        </div>
      </div>

      {/* Top Stats */}
      <div className="grid grid-4 mb-20">
        {[
          { 
            label: 'OVERALL PERFORMANCE', 
            value: loading ? <Loader size={20} className="spin" /> : `${stats.gpa}%`, 
            sub: 'Average Score', 
            sub2: `${subjects.length} subjects`, 
            icon: Award 
          },
          { 
            label: 'CLASS STANDING', 
            value: loading ? <Loader size={20} className="spin" /> : stats.rank, 
            sub: 'Rank not available', 
            sub2: 'Check with teacher', 
            icon: BarChart2 
          },
          { 
            label: 'SUBJECTS ENROLLED', 
            value: loading ? <Loader size={20} className="spin" /> : subjects.length, 
            sub: stats.credits, 
            sub2: 'All enrolled subjects', 
            icon: BookOpen 
          },
          { 
            label: 'ASSESSMENTS COMPLETED', 
            value: loading ? <Loader size={20} className="spin" /> : stats.assessments, 
            sub: 'Total Exams', 
            sub2: 'All terms combined', 
            icon: TrendingUp 
          },
        ].map((s, i) => {
          const Icon = s.icon
          return (
            <div key={i} className="stat-card">
              <div className="stat-label"><Icon size={13} style={{ marginRight: 4 }} />{s.label}</div>
              <div className="stat-value" style={{ fontSize: 26, color: 'var(--primary)' }}>{s.value}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.sub}</div>
              {s.sub2 && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.sub2}</div>}
            </div>
          )
        })}
      </div>

      {/* Subject Cards */}
      <div className="section-title">Subject Performance & Exam Details</div>
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          <Loader size={32} className="spin" style={{ margin: '0 auto 12px' }} />
          <div>Loading performance data...</div>
        </div>
      ) : subjects.length === 0 ? (
        <div className="card mb-20">
          <div className="card-body" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            No performance data available yet. Results will appear here once exams are recorded.
          </div>
        </div>
      ) : (
        <div className="grid grid-3 mb-20">
          {subjects.map((sub, i) => (
            <div key={i} className="subject-card">
              <div className="subject-card-header">
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{sub.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sub.code}</div>
                </div>
                <div className="flex items-center gap-6">
                  <span className={`tag ${sub.grade.startsWith('A') ? 'tag-green' : sub.grade.startsWith('B') ? 'tag-blue' : 'tag-orange'}`}>
                    {sub.grade} Grade
                  </span>
                </div>
              </div>
              <div style={{ padding: '12px 14px' }}>
                <div className="flex items-center gap-10 mb-10">
                  <div style={{ fontSize: 30, fontWeight: 800, color: sub.color }}>{sub.overall}%</div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)' }}>Overall Score</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{sub.exams} exams</div>
                  </div>
                </div>
                
                {/* Exam breakdown */}
                <div style={{ marginTop: 12 }}>
                  {sub.examDetails.slice(0, 3).map((exam, ei) => {
                    const percentage = exam.total > 0 ? Math.round(((exam.theory + exam.internal) / exam.total) * 100) : 0
                    return (
                      <div key={ei} style={{ marginBottom: 8 }}>
                        <div className="flex items-center justify-between mb-2">
                          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{exam.type} - {exam.term}</span>
                          <span style={{ fontSize: 12, fontWeight: 700, color: sub.color }}>{percentage}%</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${percentage}%`, background: sub.color }}></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                
                {sub.examDetails.length > 3 && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                    +{sub.examDetails.length - 3} more exams
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assessment Log */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Detailed Assessment Log</div>
            <div className="card-subtitle">All exams and assessments with marks and grades</div>
          </div>
        </div>
        {loading ? (
          <div className="card-body" style={{ textAlign: 'center', padding: '40px' }}>
            <Loader size={24} className="spin" style={{ margin: '0 auto', color: 'var(--primary)' }} />
          </div>
        ) : results.length === 0 ? (
          <div className="card-body" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            No assessment records found
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>SUBJECT</th>
                    <th>EXAM TYPE</th>
                    <th>TERM</th>
                    <th>THEORY</th>
                    <th>INTERNAL</th>
                    <th>TOTAL</th>
                    <th>GRADE</th>
                    <th>REMARKS</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((result, i) => {
                    const scored = result.theoryMarks + result.internalMarks
                    const percentage = result.totalMarks > 0 ? Math.round((scored / result.totalMarks) * 100) : 0
                    
                    return (
                      <tr key={i}>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {result.subject?.name || 'N/A'}
                        </td>
                        <td style={{ fontSize: 12.5 }}>{result.examType}</td>
                        <td style={{ fontSize: 12.5 }}>{result.term}</td>
                        <td style={{ fontSize: 12.5 }}>{result.theoryMarks}</td>
                        <td style={{ fontSize: 12.5 }}>{result.internalMarks}</td>
                        <td style={{ fontSize: 12.5, fontWeight: 600 }}>
                          {scored}/{result.totalMarks} ({percentage}%)
                        </td>
                        <td>
                          <span className={`tag ${result.grade.startsWith('A') ? 'tag-green' : result.grade.startsWith('B') ? 'tag-blue' : 'tag-orange'}`} style={{ fontSize: 12 }}>
                            {result.grade}
                          </span>
                        </td>
                        <td style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 200 }}>
                          {result.remarks || 'No remarks'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Showing {results.length} assessment{results.length !== 1 ? 's' : ''}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
