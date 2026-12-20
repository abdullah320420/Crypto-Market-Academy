
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

import {
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  ChartNoAxesCombined,
  UserCircle,
  LogOut,
} from 'lucide-react'

const adminLinks = [
  { name: 'Dashboard', path: '/admin', icon: LayoutDashboard, end: true },
  { name: 'User Management', path: '/admin/users', icon: Users },
  { name: 'Learning Report', path: '/admin/learning-report', icon: GraduationCap },
  { name: 'Trading Report', path: '/admin/trading-report', icon: ChartNoAxesCombined },
  { name: 'Learning Content', path: '/admin/learning-content', icon: BookOpen },
  { name: 'Profile', path: '/admin/profile', icon: UserCircle },
]

function AdminSidebar() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <div className="admin-brand-icon">
          <GraduationCap size={30} strokeWidth={2.2} />
        </div>

        <div className="admin-brand-text">
          <h2>Crypto Market</h2>
          <h2>Academy</h2>
        </div>
      </div>

      <nav className="admin-navigation">
        {adminLinks.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `admin-nav-item ${isActive ? 'active' : ''}`
              }
              title={item.name}
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </NavLink>
          )
        })}
      </nav>

      <button className="admin-logout-button" onClick={handleLogout}>
        <LogOut size={17} />
        <span>Logout</span>
      </button>
    </aside>
  )
}

export default AdminSidebar
