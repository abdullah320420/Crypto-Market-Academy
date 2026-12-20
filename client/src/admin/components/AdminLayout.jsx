
import { Outlet } from 'react-router-dom'
import AdminSidebar from './AdminSidebar'

// Main layout shared by all Admin pages
function AdminLayout() {
  return (
    <div className="admin-app-layout">
      {/* Admin navigation sidebar */}
      <AdminSidebar />

      {/* Display the selected Admin page */}
      <main className="admin-main-content">
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout
