
import axios from 'axios'

// Create a shared Axios instance for backend API requests
const API = axios.create({
 baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Automatically attach the logged-in user's JWT token
API.interceptors.request.use(
  (config) => {
    // Read the token saved during login
    const token = localStorage.getItem('token')

    // Send the token with protected API requests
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
