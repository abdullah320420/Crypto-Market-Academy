
import axios from 'axios'

// Use Railway backend in production and localhost during local development
const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Create a shared Axios instance
const API = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Automatically attach the logged-in user's JWT token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

export default API
