import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle,
  ClipboardCheck,
  DollarSign,
  FileText,
  TrendingUp,
  Users,
  Bus,
  Bell,
} from 'lucide-react';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    // Simulate loading with mock data
    setTimeout(() => {
      setDashboardData({
        parent: {
          name: 'Mrs. Priya Sharma',
          email: 'priya.sharma@email.com',
          phone: '+91 9876543210',
        },
        student: {
          name: 'Aarav Sharma',
          class: 'Grade 10-B',
          rollNumber: '108-01',
          admissionNo: 'ADM-2021-1234',
        },
        stats: {
          attendanceRate: 94.2,
          homeworkCompleted: 23,
          upcomingExams: 3,
          feesPending: 25000,
          notificationsUnread: 4,
          overallGrade: 'A',
        },
        todaySchedule: [
          { time: '08:00 AM', subject: 'Homeroom', teacher: 'Dr. Evans', room: 'Rm 204' },
          { time: '08:50 AM', subject: 'Physics', teacher: 'Dr. Evans', room: 'Rm 204' },
          { time: '09:45 AM', subject: 'Mathematics', teacher: 'Prof. Kumar', room: 'Rm 301' },
          { time: '10:40 AM', subject: 'Chemistry', teacher: 'Dr. Patel', room: 'Lab 1' },
          { time: '11:45 AM', subject: 'English', teacher: 'Ms. Gupta', room: 'Rm 105' },
        ],
        recentHomework: [
          {
            title: 'Optics & Lens Numerical Worksheet',
            subject: 'Physics',
            due: 'Due Today 05:00 PM',
            status: 'urgent',
          },
          {
            title: 'Chapter 5 Exercise Problems',
            subject: 'Mathematics',
            due: 'Due Tomorrow',
            status: 'pending',
          },
          {
            title: 'Essay: Nationalist Movement',
            subject: 'History',
            due: 'Due Friday Mar 01',
            status: 'completed',
          },
        ],
        upcomingExams: [
          { subject: 'Physics', date: 'Mar 05, 2025', type: 'Unit Test', syllabus: 'Chapters 1-3' },
          { subject: 'Mathematics', date: 'Mar 08, 2025', type: 'Mid-Term', syllabus: 'Full syllabus' },
          { subject: 'Chemistry', date: 'Mar 12, 2025', type: 'Practical', syllabus: 'Lab experiments' },
        ],
        recentNotifications: [
          {
            title: 'Fee Payment Reminder',
            message: 'Term 2 fees due on March 15, 2025',
            time: '2 hours ago',
            type: 'urgent',
          },
          {
            title: 'Parent-Teacher Meeting',
            message: 'Scheduled for March 20, 2025',
            time: '1 day ago',
            type: 'info',
          },
          {
            title: 'School Annual Day',
            message: 'Save the date: April 15, 2025',
            time: '3 days ago',
            type: 'info',
          },
        ],
      });
      setLoading(false);
    }, 1500); // Increased to 1.5 seconds to show skeleton loading
  }, []);

  if (loading) {
    return (
      <>
        <section className='platform-page-intro'>
          <div>
            <h2>Welcome, Parent</h2>
            <p>Loading your child's dashboard...</p>
          </div>
        </section>

        {/* Skeleton KPI Cards */}
        <section className='superadmin-overview superadmin-kpis'>
          <article className='skeleton-loading'>
            <Activity />
            <span>Attendance Rate</span>
            <strong className='skeleton-text'>--</strong>
            <small>This month</small>
          </article>

          <article className='skeleton-loading'>
            <CheckCircle />
            <span>Homework Completed</span>
            <strong className='skeleton-text'>--</strong>
            <small>Assignments</small>
          </article>

          <article className='skeleton-loading'>
            <FileText />
            <span>Upcoming Exams</span>
            <strong className='skeleton-text'>--</strong>
            <small>This month</small>
          </article>

          <article className='skeleton-loading'>
            <DollarSign />
            <span>Fees Pending</span>
            <strong className='skeleton-text'>--</strong>
            <small>Amount due</small>
          </article>
        </section>

        {/* Skeleton Panels */}
        <div className='platform-overview-grid'>
          <section className='superadmin-panel skeleton-loading'>
            <div className='superadmin-section-title'>
              <div>
                <h2>
                  <Calendar size={19} /> Today's Schedule
                </h2>
                <p>Loading classes...</p>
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
                  <Bell size={19} /> Notifications
                </h2>
                <p>Loading updates...</p>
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
      <div className='superadmin-empty'>
        <Users size={72} />
        <h3>No Children Found</h3>
        <p>
          Please contact school administration if this is incorrect.
          Your child's information needs to be linked to your parent account.
        </p>
        <button onClick={() => window.location.reload()}>
          Refresh Page
        </button>
      </div>
    );
  }

  const { parent, student, stats, todaySchedule, recentHomework, upcomingExams, recentNotifications } = dashboardData;

  return (
    <>
      <section className='platform-page-intro'>
        <div>
          <h2>Welcome, {parent.name}</h2>
          <p>
            Monitoring {student.name}'s academic progress · {student.class}
          </p>
        </div>
      </section>

      <section className='superadmin-overview superadmin-kpis'>
        <article>
          <Activity />
          <span>Attendance Rate</span>
          <strong>{stats.attendanceRate}%</strong>
          <small>This month</small>
        </article>

        <article>
          <CheckCircle />
          <span>Homework Completed</span>
          <strong>{stats.homeworkCompleted}</strong>
          <small>This month</small>
        </article>

        <article>
          <FileText />
          <span>Upcoming Exams</span>
          <strong>{stats.upcomingExams}</strong>
          <small>Next 2 weeks</small>
        </article>

        <article>
          <DollarSign />
          <span>Fees Pending</span>
          <strong>₹{stats.feesPending.toLocaleString()}</strong>
          <small>Term 2 payment</small>
        </article>
      </section>

      <div className='platform-overview-grid'>
        <section className='superadmin-panel'>
          <div className='superadmin-section-title'>
            <div>
              <h2>
                <Users size={19} /> Student Information
              </h2>
              <p>Academic details and performance</p>
            </div>
          </div>

          <div className='principal-metrics-grid'>
            <div className='principal-metric-card'>
              <div className='principal-metric-icon'>
                <Users size={20} />
              </div>
              <div>
                <span>Class & Roll No.</span>
                <strong>{student.class} · {student.rollNumber}</strong>
              </div>
            </div>

            <div className='principal-metric-card'>
              <div className='principal-metric-icon'>
                <TrendingUp size={20} />
              </div>
              <div>
                <span>Overall Grade</span>
                <strong>{stats.overallGrade}</strong>
              </div>
            </div>

            <div className='principal-metric-card'>
              <div className='principal-metric-icon'>
                <ClipboardCheck size={20} />
              </div>
              <div>
                <span>Attendance</span>
                <strong>{stats.attendanceRate}%</strong>
              </div>
            </div>

            <div className='principal-metric-card'>
              <div className='principal-metric-icon'>
                <Bell size={20} />
              </div>
              <div>
                <span>Notifications</span>
                <strong>{stats.notificationsUnread} Unread</strong>
              </div>
            </div>
          </div>
        </section>

        <section className='superadmin-panel'>
          <div className='superadmin-section-title'>
            <div>
              <h2>
                <AlertTriangle size={19} /> Quick Actions
              </h2>
              <p>Important tasks and reminders</p>
            </div>
          </div>

          <div className='principal-fee-breakdown'>
            <div className='principal-fee-item warning'>
              <span>Fee Payment Due</span>
              <strong>₹{stats.feesPending.toLocaleString()}</strong>
            </div>
            <div className='principal-fee-item'>
              <span>Homework Pending</span>
              <strong>2 Assignments</strong>
            </div>
            <div className='principal-fee-item'>
              <span>Unread Notifications</span>
              <strong>{stats.notificationsUnread}</strong>
            </div>
          </div>
        </section>
      </div>

      <section className='superadmin-panel'>
        <div className='superadmin-section-title'>
          <div>
            <h2>
              <Calendar size={19} /> Today's Class Schedule
            </h2>
            <p>Wednesday · {student.class} · {todaySchedule.length} Periods</p>
          </div>
        </div>

        <div className='platform-stat-table'>
          <div className='platform-stat-row heading'>
            <span>Time</span>
            <span>Subject & Teacher</span>
            <span>Room</span>
          </div>

          {todaySchedule.map((item, index) => (
            <div className='platform-stat-row' key={index}>
              <span>
                <strong>{item.time}</strong>
              </span>
              <span>
                <strong>{item.subject}</strong>
                <small>{item.teacher}</small>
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
                <BookOpen size={19} /> Recent Homework
              </h2>
              <p>Assignments and due dates</p>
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
                <small>{hw.subject} · {hw.due}</small>
              </div>
              <b style={{ fontSize: '11px', textTransform: 'capitalize' }}>{hw.status}</b>
            </div>
          ))}
        </section>

        <section className='superadmin-panel'>
          <div className='superadmin-section-title'>
            <div>
              <h2>
                <FileText size={19} /> Upcoming Exams
              </h2>
              <p>Exam schedule and syllabus</p>
            </div>
          </div>

          {upcomingExams.map((exam, index) => (
            <div className='platform-compact-row' key={index}>
              <div className='network-school-mark'>
                <FileText size={18} />
              </div>
              <div>
                <strong>{exam.subject} · {exam.type}</strong>
                <small>{exam.date} · {exam.syllabus}</small>
              </div>
            </div>
          ))}
        </section>
      </div>

      <section className='superadmin-panel'>
        <div className='superadmin-section-title'>
          <div>
            <h2>
              <Bell size={19} /> Recent Notifications
            </h2>
            <p>Important updates and announcements</p>
          </div>
        </div>

        {recentNotifications.map((notif, index) => (
          <div className='platform-compact-row' key={index}>
            <div
              className='network-school-mark'
              style={{
                background: notif.type === 'urgent' ? '#fee2e2' : '#dbeafe',
                color: notif.type === 'urgent' ? '#dc2626' : '#3b82f6',
              }}
            >
              <Bell size={18} />
            </div>
            <div>
              <strong>{notif.title}</strong>
              <small>{notif.message} · {notif.time}</small>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
