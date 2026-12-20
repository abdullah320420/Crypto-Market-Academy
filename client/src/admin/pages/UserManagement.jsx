
import { useEffect, useState } from 'react'

// Import icons for User Management
import { Users, RefreshCw } from 'lucide-react'

// Import Admin API service
import { getAdminUsers } from '../../services/adminService'

// Admin page for managing registered users
function UserManagement() {
  // Store registered users received from the backend
  const [users, setUsers] = useState([])

  // Manage loading and error messages
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch registered users from MongoDB
  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getAdminUsers()
      setUsers(data)
    } catch (err) {
      console.error('User Management Error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to load registered users.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Load users when the page opens
  useEffect(() => {
    fetchUsers()
  }, [])

  // Format registration date for display
  const formatDate = (date) => {
    if (!date) return 'N/A'

    return new Date(date).toLocaleDateString()
  }

  return (
    <div className="admin-page">

      {/* Fixed Page Heading */}
      <div className="admin-page-heading">
        <div>
          <h1>User Management</h1>
          <p>View registered platform users</p>
        </div>

        <Users size={28} />
      </div>

      {/* Independently Scrollable Page Content */}
      <div className="admin-page-scroll-content">

        {/* Registered users section */}
        <div className="admin-page-content">
          <div className="admin-section-heading">
            <div>
              <h2>Registered Users</h2>
              <p>Total Users: {users.length}</p>
            </div>

            {/* Refresh users list */}
            <button onClick={fetchUsers} disabled={loading}>
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {/* Loading message */}
          {loading && <p>Loading registered users...</p>}

          {/* Error message */}
          {!loading && error && <p>{error}</p>}

          {/* Users table */}
          {!loading && !error && (
            <div className="admin-table-wrapper">
              <table className="admin-users-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                  </tr>
                </thead>

                <tbody>
                  {users.length > 0 ? (
                    users.map((user) => (
                      <tr key={user._id}>
                        <td>{user.name || 'N/A'}</td>
                        <td>{user.email}</td>
                        <td>{user.username || 'N/A'}</td>
                        <td>{user.role || 'user'}</td>
                        <td>
                          {user.isVerified ? 'Verified' : 'Unverified'}
                        </td>
                        <td>{formatDate(user.createdAt)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6">No registered users found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default UserManagement
