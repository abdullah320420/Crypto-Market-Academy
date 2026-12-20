
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'

import Dashboard from './pages/Dashboard'
import MarketData from './pages/MarketData'
import LearningContent from './pages/LearningContent'
import AIAssistant from './pages/AIAssistant'
import DemoTrading from './pages/DemoTrading'
import Profile from './pages/Profile'
import Login from './pages/Login'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

// Admin layout and pages
import AdminLayout from './admin/components/AdminLayout'
import AdminDashboard from './admin/pages/AdminDashboard'
import UserManagement from './admin/pages/UserManagement'
import LearningReport from './admin/pages/LearningReport'
import TradingReport from './admin/pages/TradingReport'
import AdminLearningContent from './admin/pages/AdminLearningContent'
import AdminProfile from './admin/pages/AdminProfile'


import { useAuth } from './context/AuthContext'

import './App.css'



function ProtectedRoute({ children, requiredRole }) {
  const { isAuthenticated, user } = useAuth()

  // Redirect users who are not logged in
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Treat accounts without a saved role as normal users
  const userRole = user?.role || 'user'

  // Redirect accounts that do not have permission for this route
  if (requiredRole && userRole !== requiredRole) {
    return (
      <Navigate
        to={userRole === 'admin' ? '/admin' : '/dashboard'}
        replace
      />
    )
  }

  return children
}


function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Protected Routes */}

{/* Protected Admin Routes */}
<Route
  path="/admin"
  element={
    <ProtectedRoute requiredRole="admin">
      <AdminLayout />
    </ProtectedRoute>
  }
>
  <Route index element={<AdminDashboard />} />
  <Route path="users" element={<UserManagement />} />
  <Route path="learning-report" element={<LearningReport />} />
  <Route path="trading-report" element={<TradingReport />} />
  <Route path="learning-content" element={<AdminLearningContent />} />
  <Route path="profile" element={<AdminProfile />} />
</Route>

        <Route
          path="/"
          element={
            <ProtectedRoute requiredRole="user">
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route path="dashboard" element={<Dashboard />} />
          <Route path="market-data" element={<MarketData />} />
          <Route path="learning" element={<LearningContent />} />
          <Route path="ai-assistant" element={<AIAssistant />} />
          <Route path="demo-trading" element={<DemoTrading />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        {/* Unknown Routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
