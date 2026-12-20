
import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

import {
  updateUserProfile,
  changeUserPassword,
} from '../../services/authService'

import {
  UserRound,
  LogOut,
  ShieldCheck,
  Edit3,
  X,
  Camera,
  Eye,
  EyeOff,
} from 'lucide-react'

// Admin Profile Page
function AdminProfile() {
  const { user, token, updateUser, logout } = useAuth()
  const navigate = useNavigate()

  // Control profile, password and logout modals
  const [isEditing, setIsEditing] = useState(false)
  const [isPasswordOpen, setIsPasswordOpen] = useState(false)
  const [isLogoutOpen, setIsLogoutOpen] = useState(false)

  // Store profile picture and upload status
  const [avatarImage, setAvatarImage] = useState(
    user?.profileImage || null
  )
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const fileInputRef = useRef(null)

  // Store admin profile information
  const [profile, setProfile] = useState({
    fullName: user?.name || '',
    username: user?.username || '',
    email: user?.email || '',
  })

  // Load saved profile information from AuthContext
  useEffect(() => {
    if (user) {
      setProfile({
        fullName: user.name || '',
        username: user.username || '',
        email: user.email || '',
      })

      setAvatarImage(user.profileImage || null)
    }
  }, [user])

  // Store editable profile form values
  const [formData, setFormData] = useState(profile)

  // Store password form values
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  // Store password messages
  const [passwordNotice, setPasswordNotice] = useState('')

  // Control password visibility
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  })

  // Open Edit Profile modal
  const openEditModal = () => {
    setFormData(profile)
    setIsEditing(true)
  }

  // Handle profile input changes
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Save updated admin profile
  const saveProfile = async (event) => {
    event.preventDefault()

    try {
      const response = await updateUserProfile(
        {
          name: formData.fullName,
          username: formData.username,
          email: formData.email,
        },
        token
      )

      const updatedProfile = {
        fullName: response.user.name,
        username: response.user.username,
        email: response.user.email,
      }

      setProfile(updatedProfile)
      setFormData(updatedProfile)

      // Update profile information in AuthContext
      updateUser({
        ...user,
        ...response.user,
      })

      setIsEditing(false)
    } catch (error) {
      alert(
        error.response?.data?.message ||
        'Profile update failed. Please try again.'
      )
    }
  }

  // Handle admin profile picture selection and database upload
  const handlePhotoChange = (event) => {
    const file = event.target.files[0]

    if (!file) return

    // Allow image files only
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image.')
      event.target.value = ''
      return
    }

    // Limit image size to 5 MB
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5 MB.')
      event.target.value = ''
      return
    }

    // Convert image into Base64 format
    const reader = new FileReader()

    reader.onload = async () => {
      try {
        setIsUploadingPhoto(true)

        // Send image and required profile fields to backend
        const response = await updateUserProfile(
          {
            name: profile.fullName,
            username: profile.username,
            email: profile.email,
            profileImage: reader.result,
          },
          token
        )

        // Display saved image after successful upload
        setAvatarImage(response.user.profileImage)

        // Update saved user information in AuthContext
        updateUser({
          ...user,
          ...response.user,
        })

        alert('Profile picture saved successfully.')
      } catch (error) {
        alert(
          error.response?.data?.message ||
          'Profile picture upload failed. Please try again.'
        )
      } finally {
        setIsUploadingPhoto(false)
        event.target.value = ''
      }
    }

    reader.readAsDataURL(file)
  }

  // Handle password input changes
  const handlePasswordChange = (event) => {
    const { name, value } = event.target

    setPasswordData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Show or hide password fields
  const togglePassword = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }))
  }

  // Save new admin password
  const savePassword = async (event) => {
    event.preventDefault()

    if (passwordData.newPassword.length < 8) {
      setPasswordNotice('New password must be at least 8 characters.')
      return
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordNotice('New password and confirmation do not match.')
      return
    }

    try {
      const response = await changeUserPassword(
        {
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        },
        token
      )

      setPasswordNotice(
        response.message || 'Password updated successfully.'
      )

      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })
    } catch (error) {
      setPasswordNotice(
        error.response?.data?.message ||
        'Password change failed. Please try again.'
      )
    }
  }

  // Close password modal and reset its fields
  const closePasswordModal = () => {
    setIsPasswordOpen(false)
    setPasswordNotice('')

    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    })

    setShowPasswords({
      current: false,
      new: false,
      confirm: false,
    })
  }

  // Confirm admin logout
  const confirmLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="profile-page">

      {/* Fixed Admin Profile Heading */}
      <div className="profile-header">
        <h1>Admin Profile</h1>
        <p>Manage your administrator account and personal information.</p>
      </div>

      {/* Independently Scrollable Profile Content */}
      <div className="profile-scroll-content">

        {/* Profile Information Layout */}
        <div className="profile-main-grid">

          {/* Admin Account Card */}
          <div className="profile-card profile-user-card">

            {/* Admin Profile Picture */}
            <div className="profile-avatar">

              {avatarImage ? (
                <img
                  src={avatarImage}
                  alt="Admin Profile"
                  className="profile-avatar-image"
                />
              ) : (
                <UserRound size={42} />
              )}

              {/* Hidden image file input */}
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={handlePhotoChange}
                hidden
              />

              {/* Change Profile Picture Button */}
              <button
                type="button"
                className="profile-camera-button"
                title="Change photo"
                disabled={isUploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera size={16} />
              </button>

            </div>

            {isUploadingPhoto && (
              <p>Uploading picture...</p>
            )}

            <h2>{profile.fullName || 'Admin'}</h2>

            <p className="profile-user-email">
              {profile.email || 'Not available'}
            </p>

            <div className="profile-role">
              <ShieldCheck size={15} />
              Administrator
            </div>

            <div className="profile-user-details">
              <div>
                <span>Account Status</span>
                <strong>Active</strong>
              </div>

              <div>
                <span>Account Type</span>
                <strong>Administrator</strong>
              </div>
            </div>
          </div>

          {/* Personal Information Card */}
          <div className="profile-card profile-information-card">

            <div className="profile-section-heading">
              <div>
                <h2>Personal Information</h2>
                <p>Your administrator account details.</p>
              </div>

              <button
                className="profile-edit-button"
                onClick={openEditModal}
                type="button"
              >
                <Edit3 size={15} />
                Edit Profile
              </button>
            </div>

            <div className="profile-info-grid">

              <div className="profile-info-item">
                <span>Full Name</span>
                <strong>{profile.fullName}</strong>
              </div>

              <div className="profile-info-item">
                <span>Email Address</span>
                <strong>{profile.email}</strong>
              </div>

              <div className="profile-info-item">
                <span>Username</span>
                <strong>{profile.username}</strong>
              </div>

              <div className="profile-info-item">
                <span>Account Type</span>
                <strong>Administrator</strong>
              </div>

            </div>
          </div>
        </div>

        {/* Admin Account Settings */}
        <div className="profile-card profile-settings-card">

          <div className="profile-section-heading">
            <div>
              <h2>Account Settings</h2>
              <p>Manage your administrator account security.</p>
            </div>

            <ShieldCheck size={21} />
          </div>

          {/* Password and Security Setting */}
          <div className="profile-setting-row">

            <div className="profile-setting-icon">
              <ShieldCheck size={19} />
            </div>

            <div className="profile-setting-text">
              <strong>Password & Security</strong>
              <span>Manage your administrator account password.</span>
            </div>

            <button
              className="profile-setting-button"
              type="button"
              onClick={() => {
                setPasswordNotice('')
                setIsPasswordOpen(true)
              }}
            >
              Manage
            </button>

          </div>

          {/* Admin Logout Setting */}
          <div className="profile-setting-row">

            <div className="profile-setting-icon">
              <LogOut size={19} />
            </div>

            <div className="profile-setting-text">
              <strong>Logout</strong>
              <span>Sign out from your administrator account.</span>
            </div>

            <button
              className="profile-setting-button"
              type="button"
              onClick={() => setIsLogoutOpen(true)}
            >
              Logout
            </button>

          </div>
        </div>

        {/* Edit Profile Modal */}
        {isEditing && (
          <div
            className="profile-modal-overlay"
            onClick={() => setIsEditing(false)}
          >
            <div
              className="profile-modal"
              onClick={(event) => event.stopPropagation()}
            >

              <div className="profile-modal-header">
                <div>
                  <h2>Edit Admin Profile</h2>
                  <p>Update your administrator information.</p>
                </div>

                <button
                  className="profile-modal-close"
                  onClick={() => setIsEditing(false)}
                  type="button"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={saveProfile}>

                <div className="profile-modal-field">
                  <label>Full Name</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="profile-modal-field">
                  <label>Username</label>
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="profile-modal-field">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="profile-modal-actions">

                  <button
                    type="button"
                    className="profile-cancel-button"
                    onClick={() => setIsEditing(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="profile-save-button"
                  >
                    Save Changes
                  </button>

                </div>
              </form>
            </div>
          </div>
        )}

        {/* Change Password Modal */}
        {isPasswordOpen && (
          <div
            className="profile-modal-overlay"
            onClick={closePasswordModal}
          >
            <div
              className="profile-modal"
              onClick={(event) => event.stopPropagation()}
            >

              <div className="profile-modal-header">
                <div>
                  <h2>Password & Security</h2>
                  <p>Update your administrator account password.</p>
                </div>

                <button
                  className="profile-modal-close"
                  onClick={closePasswordModal}
                  type="button"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={savePassword}>

                {/* Current Password */}
                {[
                  {
                    label: 'Current Password',
                    name: 'currentPassword',
                    field: 'current',
                  },
                  {
                    label: 'New Password',
                    name: 'newPassword',
                    field: 'new',
                  },
                  {
                    label: 'Confirm New Password',
                    name: 'confirmPassword',
                    field: 'confirm',
                  },
                ].map((item) => (
                  <div className="profile-modal-field" key={item.name}>
                    <label>{item.label}</label>

                    <div className="profile-password-input">
                      <input
                        type={
                          showPasswords[item.field] ? 'text' : 'password'
                        }
                        name={item.name}
                        value={passwordData[item.name]}
                        onChange={handlePasswordChange}
                        placeholder={`Enter ${item.label.toLowerCase()}`}
                        required
                      />

                      <button
                        type="button"
                        onClick={() => togglePassword(item.field)}
                        title="Show or hide password"
                      >
                        {showPasswords[item.field] ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}

                <p className="profile-password-hint">
                  New password must contain at least 8 characters.
                </p>

                {passwordNotice && (
                  <p className="profile-password-notice">
                    {passwordNotice}
                  </p>
                )}

                <div className="profile-modal-actions">

                  <button
                    type="button"
                    className="profile-cancel-button"
                    onClick={closePasswordModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="profile-save-button"
                  >
                    Update Password
                  </button>

                </div>
              </form>
            </div>
          </div>
        )}

        {/* Logout Confirmation Modal */}
        {isLogoutOpen && (
          <div
            className="profile-modal-overlay"
            onClick={() => setIsLogoutOpen(false)}
          >
            <div
              className="profile-modal profile-logout-modal"
              onClick={(event) => event.stopPropagation()}
            >

              <div className="profile-modal-header">
                <div>
                  <h2>Confirm Logout</h2>
                  <p>
                    Are you sure you want to logout from your admin account?
                  </p>
                </div>

                <button
                  className="profile-modal-close"
                  onClick={() => setIsLogoutOpen(false)}
                  type="button"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="profile-modal-actions">

                <button
                  type="button"
                  className="profile-cancel-button"
                  onClick={() => setIsLogoutOpen(false)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="profile-logout-confirm-button"
                  onClick={confirmLogout}
                >
                  Confirm Logout
                </button>

              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default AdminProfile
