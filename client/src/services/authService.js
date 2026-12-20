import API from './api'

export const registerUser = async (userData) => {
  const response = await API.post('/auth/register', userData)
  return response.data
}

export const loginUser = async (userData) => {
  const response = await API.post('/auth/login', userData)
  return response.data
}

export const getUserProfile = async (token) => {
  const response = await API.get('/users/profile', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

export const updateUserProfile = async (userData, token) => {
  const response = await API.put('/users/profile', userData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

// Delete User Account
export const deleteUserAccount = async (password, token) => {
  const response = await API.delete('/auth/delete-account', {
    data: { password },
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return response.data
}

export const changeUserPassword = async (passwordData, token) => {
  const response = await API.put(
    '/auth/change-password',
    passwordData,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )

  return response.data
}

// Verify User Email
export const verifyUserEmail = async (token, email) => {
  const response = await API.get('/auth/verify-email', {
    params: { token, email },
  })

  return response.data
}

// Verify forget password
export const forgotUserPassword = async (email) => {
  const response = await API.post('/auth/forgot-password', { email })
  return response.data
}

//verify reset password
export const resetUserPassword = async (resetData) => {
  const response = await API.post('/auth/reset-password', resetData)
  return response.data
}