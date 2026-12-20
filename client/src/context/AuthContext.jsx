
import { createContext, useContext, useState, useEffect } from 'react'
import {
  loginUser,
  registerUser,
  getUserProfile,
} from '../services/authService'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user')
    return savedUser ? JSON.parse(savedUser) : null
  })

  const [token, setToken] = useState(() => {
    return localStorage.getItem('token') || null
  })

  // Refresh ke baad backend se latest profile reload karein
  useEffect(() => {
    if (!token) return

    let cancelled = false

    const refreshUserProfile = async () => {
      try {
        const profileData = await getUserProfile(token)

        if (cancelled || !profileData.user) return

        // Latest user information including profile image
        localStorage.setItem(
          'user',
          JSON.stringify(profileData.user)
        )

        setUser(profileData.user)
      } catch (error) {
        // Network error par saved user information preserve karein
        console.error(
          'Failed to reload user profile:',
          error.response?.data?.message || error.message
        )
      }
    }

    refreshUserProfile()

    return () => {
      cancelled = true
    }
  }, [token])

  // Save login information in localStorage
  const saveAuthData = (data) => {
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))

    setToken(data.token)
    setUser(data.user)
  }

  // Register new user
  const register = async (userData) => {
    const data = await registerUser(userData)
    return data
  }

  // Login and fetch complete profile information
  const login = async (userData) => {
    const data = await loginUser(userData)

    const profileData = await getUserProfile(data.token)

    const completeData = {
      ...data,
      user: profileData.user,
    }

    saveAuthData(completeData)

    return completeData
  }

  // Update user information throughout the application
  const updateUser = (updatedUser) => {
    localStorage.setItem('user', JSON.stringify(updatedUser))
    setUser(updatedUser)
  }

  // Logout user
  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')

    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token),
        register,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
