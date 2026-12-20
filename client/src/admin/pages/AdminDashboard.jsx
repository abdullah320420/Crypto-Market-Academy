
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

// Import icons for dashboard statistics
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  BookOpen,
  Eye,
} from 'lucide-react'

// Import Admin Dashboard API service
import { getAdminDashboardStats } from '../../services/adminService'

// Main landing page for the Admin module
function AdminDashboard() {
  // Navigate to the relevant admin section when a card is clicked
  const navigate = useNavigate()

  // Store statistics received from the backend
  const [stats, setStats] = useState({
    totalUsers: 0,
    verifiedUsers: 0,
    totalLessons: 0,
    publishedLessons: 0,
  })

  // Manage loading and error messages
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch dashboard statistics when the page loads
  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setLoading(true)
        setError('')

        // Get real statistics from MongoDB through our backend
        const data = await getAdminDashboardStats()

        // Update dashboard statistics
        setStats(data)
      } catch (err) {
        console.error('Admin Dashboard Error:', err)

        setError(
          err.response?.data?.message ||
          'Unable to load dashboard statistics.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardStats()
  }, [])

  // Dashboard statistics cards with their destination pages
  const dashboardStats = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      path: '/admin/users',
    },
    {
      title: 'Verified Users',
      value: stats.verifiedUsers,
      icon: ShieldCheck,
      path: '/admin/users',
    },
    {
      title: 'Total Lessons',
      value: stats.totalLessons,
      icon: BookOpen,
      path: '/admin/learning-content',
    },
    {
      title: 'Published Lessons',
      value: stats.publishedLessons,
      icon: Eye,
      path: '/admin/learning-content',
    },
  ]

  return (
    <div className="admin-dashboard">

      {/* Fixed Admin dashboard heading */}
      <div className="admin-page-heading">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Welcome to Crypto Market Academy Administration</p>
        </div>

        <LayoutDashboard size={28} />
      </div>

      {/* Independently scrollable dashboard content */}
      <div className="admin-dashboard-scroll-content">

        {/* Dashboard statistics section */}
        <div className="admin-dashboard-content">
          <h2>Overview</h2>

          {/* Show loading message while fetching data */}
          {loading && <p>Loading dashboard statistics...</p>}

          {/* Show error if API request fails */}
          {!loading && error && <p>{error}</p>}

          {/* Display statistics after successful API response */}
          {!loading && !error && (
            <div className="admin-stats-grid">
              {dashboardStats.map((item) => {
                const Icon = item.icon

                return (
                  <div
                    className="admin-stat-card"
                    key={item.title}
                    onClick={() => navigate(item.path)}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open ${item.title} section`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        navigate(item.path)
                      }
                    }}
                  >
                    <div className="admin-stat-info">
                      <p>{item.title}</p>
                      <h3>{item.value}</h3>
                    </div>

                    <Icon size={28} />
                  </div>
                )
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default AdminDashboard
