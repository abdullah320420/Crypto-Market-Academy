
import { useEffect, useState } from 'react'

// Import icons for Learning Report
import {
  GraduationCap,
  Users,
  BookOpen,
  CheckCircle,
  RefreshCw,
} from 'lucide-react'

// Import Admin Learning Report API service
import { getLearningReport } from '../../services/adminService'

// Admin page for monitoring users' learning progress
function LearningReport() {
  // Store learning statistics received from the backend
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeLearners: 0,
    totalCompletions: 0,
    totalLessons: 0,
  })

  // Store individual student learning progress
  const [students, setStudents] = useState([])

  // Manage loading and error messages
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch learning report data from MongoDB
  const fetchLearningReport = async () => {
    try {
      setLoading(true)
      setError('')

      // Get learning report statistics and student progress
      const data = await getLearningReport()

      // Update report statistics
      setStats(data.stats)

      // Update individual student progress
      setStudents(data.students)
    } catch (err) {
      console.error('Learning Report Error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to load learning report.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Load learning report when the page opens
  useEffect(() => {
    fetchLearningReport()
  }, [])

  // Learning statistics cards
  const learningStats = [
    {
      title: 'Total Students',
      value: stats.totalStudents,
      icon: Users,
    },
    {
      title: 'Active Learners',
      value: stats.activeLearners,
      icon: GraduationCap,
    },
    {
      title: 'Total Completions',
      value: stats.totalCompletions,
      icon: CheckCircle,
    },
    {
      title: 'Published Lessons',
      value: stats.totalLessons,
      icon: BookOpen,
    },
  ]

  // Format registration date for display
  const formatDate = (date) => {
    if (!date) return 'N/A'

    return new Date(date).toLocaleDateString()
  }

  return (
    <div className="admin-learning-report-page">

      {/* Fixed Learning Report Heading */}
      <div className="admin-page-heading admin-learning-report-header">
        <div>
          <h1>Learning Report</h1>
          <p>Monitor learning activity and course completion</p>
        </div>

        <GraduationCap size={28} />
      </div>

      {/* Only this section scrolls */}
      <div className="admin-learning-report-scroll">

        {/* Learning report content */}
        <div className="admin-dashboard-content">
          <div className="admin-section-heading">
            <div>
              <h2>Learning Progress Overview</h2>
              <p>Track student learning performance</p>
            </div>

            {/* Refresh report data */}
            <button onClick={fetchLearningReport} disabled={loading}>
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {/* Loading message */}
          {loading && <p>Loading learning report...</p>}

          {/* Error message */}
          {!loading && error && <p>{error}</p>}

          {/* Display learning report after successful API response */}
          {!loading && !error && (
            <>
              {/* Learning statistics cards */}
              <div className="admin-stats-grid">
                {learningStats.map((item) => {
                  const Icon = item.icon

                  return (
                    <div className="admin-stat-card" key={item.title}>
                      <div className="admin-stat-info">
                        <p>{item.title}</p>
                        <h3>{item.value}</h3>
                      </div>

                      <Icon size={28} />
                    </div>
                  )
                })}
              </div>

              {/* Individual student progress table */}
              <div className="admin-section-heading">
                <div>
                  <h2>Student Learning Progress</h2>
                  <p>Total Students: {students.length}</p>
                </div>
              </div>

              <div className="admin-table-wrapper">
                <table className="admin-users-table">
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Email</th>
                      <th>Completed Lessons</th>
                      <th>Progress</th>
                      <th>Joined</th>
                    </tr>
                  </thead>

                  <tbody>
                    {students.length > 0 ? (
                      students.map((student) => (
                        <tr key={student._id}>
                          <td>{student.name || 'N/A'}</td>
                          <td>{student.email}</td>

                          <td>
                            {student.completedCount} / {student.totalLessons}
                          </td>

                          <td>
                            {student.completionPercentage}%
                          </td>

                          <td>{formatDate(student.createdAt)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5">
                          No student learning records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  )
}

export default LearningReport
