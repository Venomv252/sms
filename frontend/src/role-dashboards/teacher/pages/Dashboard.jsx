import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle,
  ClipboardCheck,
  FileText,
  GraduationCap,
  TrendingUp,
  Users,
} from 'lucide-react';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    // Simulate loading with mock data
    setTimeout(() => {
      setDashboardData({
        teacher: {
          name: 'Dr. Alistair Evans',
          designation: 'Senior Post-Graduate Teacher',
          subject: 'Physics & Homeroom Lead Grade 10-B',
          employeeId: 'TCH-2024-001',
        },
        stats: {
          totalStudents: 156,
          classesToday: 5,
          attendanceRate: 92.8,
          homeworkPending: 8,
          syllabusProgress: 88.5,
          examsToGrade: 18,
        },
        todayClasses: [
          { time: '08:00 AM', class: 'Grade 10-B', subject: 'Homeroom', room: 'Rm 204' },
          { time: '08:50 AM', class: 'Grade 10-B', subject: 'Physics', room: 'Rm 204' },
          { time: '09:45 AM', class: 'Grade 12-A', subject: 'Practical Lab', room: 'Lab 2' },
          { time: '11:45 AM', class: 'Free Period', subject: 'Academic Planning', room: 'Faculty Common' },
          { time: '01:15 PM', class: 'Remedial', subject: 'Problem Solving', room: 'Tutorial Room 3' },
        ],
        recentHomework: [
          {
            title: 'Optics & Lens Numerical Worksheet',
            class: 'Grade 10-B · Physics',
            due: 'Due Today 05:00 PM',
            submissions: '34/42 (81%)',
            status: 'urgent',
          },
          {
            title: 'Physics Practical Journal Verification',
            class: 'Grade 12-A · Advanced Physics',
            due: 'Due Friday Mar 01',
            submissions: '18/42 (43%)',
            status: 'pending',
          },
          {
            title: 'Nationalist Centers Map Work',
            class: 'Grade 10-B · Cross-Curricular',
            due: 'Due Monday Mar 04',
            submissions: '39/42 Finished',
            status: 'good',
          },
        ],
        homeroomActivity: [
          { roll: '108-01', name: 'Aarav Sharma', status: 'Present', entry: '07:46 AM' },
          { roll: '108-02', name: 'Ananya Mukherjee', status: 'Late', entry: '07:51 AM' },
          { roll: '108-08', name: 'Rohan Varma', status: 'Late', entry: '09:04 AM' },
          { roll: '108-14', name: 'Tanya Mukherjee', status: 'Medical Leave', entry: 'Excused' },
          { roll: '108-22', name: 'Vikramaditya Singh', status: 'Absent', entry: 'No Tag' },
        ],
      });
      setLoading(false);
    }, 800);
  }, []);

  if (loading) {
    return (
      <>
        <section className='platform-page-intro'>
          <div>
            <h2>Good morning, Teacher</h2>
            <p>Loading your dashboard...</p>
          </div>
        </section>

        {/* Skeleton KPI Cards */}
        <section className='superadmin-overview superadmin-kpis'>
          <article className='skeleton-loading'>
            <Users />
            <span>Total Students</span>
            <strong className='skeleton-text'>--</strong>
            <small>Across all classes</small>
          </article>

          <article className='skeleton-loading'>
            <Calendar />
            <span>Classes Today</span>
            <strong className='skeleton-text'>--</strong>
            <small>Teaching periods</small>
          </article>

          <article className='skeleton-loading'>
            <Activity />
            <span>Attendance Rate</span>
            <strong className='skeleton-text'>--</strong>
            <small>This month</small>
          </article>

          <article className='skeleton-loading'>
            <FileText />
            <span>Homework Pending</span>
            <strong className='skeleton-text'>--</strong>
            <small>Submissions to review</small>
          </article>
        </section>

        {/* Skeleton Panels */}
        <div className='platform-overview-grid'>
          <section className='superadmin-panel skeleton-loading'>
            <div className='superadmin-section-title'>
              <div>
                <h2>
                  <Activity size={19} /> Key Teaching Metrics
                </h2>
                <p>Your performance indicators</p>
              </div>
            </div>
            <div className='skeleton-row'>
              <div className='skeleton-icon'></div>
              <div className='skeleton-content'>
                <div className='skeleton-line skeleton-line-title'></div>
                <div className='skeleton-line skeleton-line-subtitle'></div>
              </div>
            </div>
            <div className='skeleton-row'>
              <div className='skeleton-icon'></div>
              <div className='skeleton-content'>
                <div className='skeleton-line skeleton-line-title'></div>
                <div className='skeleton-line skeleton-line-subtitle'></div>
              </div>
            </div>
          </section>

          <section className='superadmin-panel skeleton-loading'>
            <div className='superadmin-section-title'>
              <div>
                <h2>
                  <AlertTriangle size={19} /> Attention Required
                </h2>
                <p>Pending actions and alerts</p>
              </div>
            </div>
            <div className='skeleton-row'>
              <div className='skeleton-icon'></div>
              <div className='skeleton-content'>
                <div className='skeleton-line skeleton-line-title'></div>
              </div>
            </div>
          </section>
        </div>
      </>
    );
  }

  if (!dashboardData) {
    return (
      <div className='superadmin-error'>
        <AlertTriangle size={20} />
        No dashboard data available
      </div>
    );
  }

  const { teacher, stats, todayClasses, recentHomework, homeroomActivity } = dashboardData;

  return (
    <>
      <section className='platform-page-intro'>
        <div>
          <h2>Good morning, {teacher.name}</h2>
          <p>
            {teacher.designation} · {teacher.subject}
          </p>
        </div>
      </section>

      <section className='superadmin-overview superadmin-kpis'>
        <article>
          <Users />
          <span>Total Students</span>
          <strong>{stats.totalStudents}</strong>
          <small>Across all classes</small>
        </article>

        <article>
          <Calendar />
          <span>Classes Today</span>
          <strong>{stats.classesToday}</strong>
          <small>Teaching periods</small>
        </article>

        <article>
          <Activity />
          <span>Attendance Rate</span>
          <strong>{stats.attendanceRate}%</strong>
          <small>This month</small>
        </article>

        <article>
          <FileText />
          <span>Homework Pending</span>
          <strong>{stats.homeworkPending}</strong>
          <small>Submissions to review</small>
        </article>
      </section>

      <div className='platform-overview-grid'>
        <section className='superadmin-panel'>
          <div className='superadmin-section-title'>
            <div>
              <h2>
                <Activity size={19} /> Key Teaching Metrics
              </h2>
              <p>Your performance indicators</p>
            </div>
          </div>

          <div className='principal-metrics-grid'>
            <div className='principal-metric-card'>
              <div className='principal-metric-icon'>
                <BookOpen size={20} />
              </div>
              <div>
                <span>Syllabus Progress</span>
                <strong>{stats.syllabusProgress}%</strong>
              </div>
            </div>

            <div className='principal-metric-card'>
              <div className='principal-metric-icon'>
                <FileText size={20} />
              </div>
              <div>
                <span>Exams to Grade</span>
                <strong>{stats.examsToGrade}</strong>
              </div>
            </div>

            <div className='principal-metric-card'>
              <div className='principal-metric-icon'>
                <CheckCircle size={20} />
              </div>
              <div>
                <span>Attendance Marked</span>
                <strong>100%</strong>
              </div>
            </div>

            <div className='principal-metric-card'>
              <div className='principal-metric-icon'>
                <TrendingUp size={20} />
              </div>
              <div>
                <span>Class Average</span>
                <strong>79.4%</strong>
              </div>
            </div>
          </div>
        </section>

        <section className='superadmin-panel'>
          <div className='superadmin-section-title'>
            <div>
              <h2>
                <AlertTriangle size={19} /> Attention Required
              </h2>
              <p>Pending actions and alerts</p>
            </div>
          </div>

          <div className='principal-fee-breakdown'>
            <div className='principal-fee-item warning'>
              <span>Homeroom Attendance</span>
              <strong>Overdue</strong>
            </div>
            <div className='principal-fee-item'>
              <span>Homework to Review</span>
              <strong>{stats.homeworkPending}</strong>
            </div>
            <div className='principal-fee-item'>
              <span>Parent Complaints</span>
              <strong>5</strong>
            </div>
          </div>
        </section>
      </div>

      <section className='superadmin-panel'>
        <div className='superadmin-section-title'>
          <div>
            <h2>
              <Calendar size={19} /> Today's Teaching Schedule
            </h2>
            <p>Wednesday · 5 Periods · 2 Labs</p>
          </div>
        </div>

        <div className='platform-stat-table'>
          <div className='platform-stat-row heading'>
            <span>Time</span>
            <span>Class & Subject</span>
            <span>Room</span>
          </div>

          {todayClasses.map((item, index) => (
            <div className='platform-stat-row' key={index}>
              <span>
                <strong>{item.time}</strong>
              </span>
              <span>
                <strong>{item.class}</strong>
                <small>{item.subject}</small>
              </span>
              <b>{item.room}</b>
            </div>
          ))}
        </div>
      </section>

      <div className='platform-overview-grid'>
        <section className='superadmin-panel'>
          <div className='superadmin-section-title'>
            <div>
              <h2>
                <FileText size={19} /> Recent Homework Assignments
              </h2>
              <p>Submission status and deadlines</p>
            </div>
          </div>

          {recentHomework.map((hw, index) => (
            <div className='platform-compact-row' key={index}>
              <div
                className='network-school-mark'
                style={{
                  background:
                    hw.status === 'urgent'
                      ? '#fee2e2'
                      : hw.status === 'pending'
                      ? '#fef3c7'
                      : '#d1fae5',
                  color:
                    hw.status === 'urgent'
                      ? '#dc2626'
                      : hw.status === 'pending'
                      ? '#f59e0b'
                      : '#16a34a',
                }}
              >
                <FileText size={18} />
              </div>
              <div>
                <strong>{hw.title}</strong>
                <small>
                  {hw.class} · {hw.submissions}
                </small>
              </div>
              <b style={{ fontSize: '11px' }}>{hw.due}</b>
            </div>
          ))}
        </section>

        <section className='superadmin-panel'>
          <div className='superadmin-section-title'>
            <div>
              <h2>
                <ClipboardCheck size={19} /> Homeroom Activity
              </h2>
              <p>Grade 10-B attendance today</p>
            </div>
          </div>

          {homeroomActivity.map((student, index) => (
            <div className='platform-compact-row' key={index}>
              <div
                className='network-school-mark'
                style={{
                  background:
                    student.status === 'Present'
                      ? '#d1fae5'
                      : student.status === 'Late'
                      ? '#fef3c7'
                      : student.status === 'Medical Leave'
                      ? '#dbeafe'
                      : '#fee2e2',
                  color:
                    student.status === 'Present'
                      ? '#16a34a'
                      : student.status === 'Late'
                      ? '#f59e0b'
                      : student.status === 'Medical Leave'
                      ? '#3b82f6'
                      : '#dc2626',
                }}
              >
                {student.roll.split('-')[1]}
              </div>
              <div>
                <strong>{student.name}</strong>
                <small>
                  {student.roll} · {student.status}
                </small>
              </div>
              <b style={{ fontSize: '11px' }}>{student.entry}</b>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
