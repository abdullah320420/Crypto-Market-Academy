
import API from './api'

// Fetch real Admin Dashboard statistics from the backend
export const getAdminDashboardStats = async () => {
  const response = await API.get('/admin/dashboard-stats')

  // Return statistics received from MongoDB through the backend
  return response.data.stats
}

// Fetch all registered normal users for Admin User Management
export const getAdminUsers = async () => {
  const response = await API.get('/admin/users')

  // Return the registered users list
  return response.data.users
}

// Fetch complete Demo Trading Report for Admin
export const getTradingReport = async () => {
  const response = await API.get('/admin/trading-report')
  return response.data
}

// Fetch Admin Learning Report from the backend
export const getLearningReport = async () => {
  const response = await API.get('/admin/learning-report')

  // Return learning statistics and individual student progress
  return response.data
}
