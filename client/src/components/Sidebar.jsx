
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

import {
  LayoutDashboard,
  CandlestickChart,
  BookOpen,
  Bot,
  Wallet,
  GraduationCap,
  UserRound,
  LogOut,
} from 'lucide-react'

const menuItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Market Data', path: '/market-data', icon: CandlestickChart },
  { name: 'Learning Content', path: '/learning', icon: BookOpen },
  { name: 'AI Assistant', path: '/ai-assistant', icon: Bot },
  { name: 'Demo Trading', path: '/demo-trading', icon: Wallet },
  { name: 'Profile', path: '/profile', icon: UserRound },
]

function Sidebar() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <GraduationCap size={30} strokeWidth={2.2} />
        </div>
        <div>
          <h2>Crypto Market</h2>
          <h2>Academy</h2>
        </div>
      </div>

      <nav className="navigation">
        {menuItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={19} />
              {item.name}
            </NavLink>
          )
        })}
      </nav>

      <button className="logout-button" onClick={handleLogout}>
        <LogOut size={17} />
        Logout
      </button>
    </aside>
  )
}

export default Sidebar
