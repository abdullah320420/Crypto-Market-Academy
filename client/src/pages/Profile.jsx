
import { useNavigate } from 'react-router-dom'
import {
  deleteUserAccount,
  updateUserProfile,
  changeUserPassword,
} from '../services/authService'
import { useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'

import {
  UserRound,
  Mail,
  ShieldCheck,
  Settings,
  Camera,
  Edit3,
  LockKeyhole,
  LogOut,
  X,
  Eye,
  EyeOff,
} from 'lucide-react'

function Profile() {
  const { logout, token, user, updateUser } = useAuth()
  const navigate = useNavigate()

  const [isEditing, setIsEditing] = useState(false)
  const [isPasswordOpen, setIsPasswordOpen] = useState(false)
  const [isEmailOpen, setIsEmailOpen] = useState(false)
  const [isLogoutOpen, setIsLogoutOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const [newEmail, setNewEmail] = useState('')

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
    delete: false,
  })

  const [passwordNotice, setPasswordNotice] = useState('')
  const [avatarImage, setAvatarImage] = useState(user?.profileImage || null)
  const fileInputRef = useRef(null)

  const [profile, setProfile] = useState({
    fullName: user?.name || '',
    username:
      user?.username ||
      user?.name?.toLowerCase().replace(/\s+/g, '') ||
      '',
    email: user?.email || '',
  })

  const [formData, setFormData] = useState(profile)

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  // Open profile editing modal with existing information.
  const openEditModal = () => {
    setFormData(profile)
    setIsEditing(true)
  }

  // Handle profile input changes.
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Save updated profile information to the backend.
  const saveProfile = async (event) => {
    event.preventDefault()

    try {
      const response = await updateUserProfile(
        {
          name: formData.fullName,
          email: formData.email,
          username: formData.username,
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

      updateUser({
        ...user,
        id: user?.id || response.user._id,
        name: response.user.name,
        username: response.user.username,
        email: response.user.email,
      })

      setIsEditing(false)
    } catch (error) {
      alert(
        error.response?.data?.message ||
        'Profile update failed. Please try again.'
      )
    }
  }

  // Delete account after verifying the current password.
  const handleDeleteAccount = async () => {
    setDeleteError('')
    setIsDeleting(true)

    try {
      await deleteUserAccount(deletePassword, token)

      setIsDeleteOpen(false)
      logout()
      navigate('/login', { replace: true })
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
        'Account deletion failed. Please try again.'
      )
    } finally {
      setIsDeleting(false)
    }
  }

    // Validate, preview, and permanently save the profile picture.
  const handlePhotoChange = (event) => {
    const file = event.target.files[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5 MB.')
      return
    }

    const reader = new FileReader()

    reader.onload = async () => {
      try {
        const imageData = reader.result

        // Save profile picture to MongoDB through the backend.
        const response = await updateUserProfile(
          {
            name: profile.fullName,
            email: profile.email,
            username: profile.username,
            profileImage: imageData,
          },
          token
        )

        // Display the saved image.
        setAvatarImage(response.user.profileImage)

        // Update global user state and localStorage.
        updateUser({
          ...user,
          ...response.user,
          id: response.user._id || user?.id,
        })

        alert('Profile picture updated successfully.')
      } catch (error) {
        alert(
          error.response?.data?.message ||
          'Profile picture upload failed. Please try again.'
        )
      }
    }

    reader.readAsDataURL(file)
  }

  // Handle password form changes.
  const handlePasswordChange = (event) => {
    const { name, value } = event.target

    setPasswordData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // Show or hide individual password fields.
  const togglePassword = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }))
  }

  // Validate and update the account password.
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

      setPasswordNotice(response.message)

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

  // Close password modal and reset its form.
  const closePasswordModal = () => {
    setIsPasswordOpen(false)
    setPasswordNotice('')

    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    })
  }

  // Open email management modal.
  const openEmailModal = () => {
    setNewEmail(profile.email)
    setIsEmailOpen(true)
  }

  // Update email in the current profile display.
  const saveEmail = (event) => {
    event.preventDefault()

    setProfile((previous) => ({
      ...previous,
      email: newEmail.trim(),
    }))

    setIsEmailOpen(false)
  }

  // Reusable password input field.
  const passwordField = (label, name, field) => (
    <div className="profile-modal-field">
      <label>{label}</label>

      <div className="profile-password-input">
        <input
          type={showPasswords[field] ? 'text' : 'password'}
          name={name}
          value={passwordData[name]}
          onChange={handlePasswordChange}
          placeholder={`Enter ${label.toLowerCase()}`}
          required
        />

        <button
          type="button"
          onClick={() => togglePassword(field)}
          title="Show or hide password"
        >
          {showPasswords[field] ? (
            <EyeOff size={18} />
          ) : (
            <Eye size={18} />
          )}
        </button>
      </div>
    </div>
  )

  return (
    <div className="profile-page">

      {/* Fixed page header - stays visible while content scrolls. */}
      <div className="profile-header">
        <div>
          <h1>My Profile</h1>
          <p>Manage your account and personal information.</p>
        </div>
      </div>

      {/* Independent scrolling area for all profile content. */}
      <div className="profile-scroll-content">

        <div className="profile-main-grid">

          {/* User profile card */}
          <div className="profile-card profile-user-card">
            <div className="profile-avatar">
              {avatarImage ? (
                <img
                  src={avatarImage}
                  alt="Profile"
                  className="profile-avatar-image"
                />
              ) : (
                <UserRound size={42} />
              )}

              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={handlePhotoChange}
                hidden
              />

              <button
                type="button"
                className="profile-camera-button"
                title="Change photo"
                onClick={() => fileInputRef.current.click()}
              >
                <Camera size={16} />
              </button>
            </div>

            <h2>{profile.fullName}</h2>
            <p className="profile-user-email">{profile.email}</p>

            <div className="profile-role">
              <ShieldCheck size={15} />
              Regular User
            </div>

            <div className="profile-user-details">
              <div>
                <span>Account Status</span>
                <strong>Active</strong>
              </div>

              <div>
                <span>Member Since</span>
                <strong>December 2026</strong>
              </div>
            </div>
          </div>

          {/* Personal information card */}
          <div className="profile-card profile-information-card">
            <div className="profile-section-heading">
              <div>
                <h2>Personal Information</h2>
                <p>Your basic account details.</p>
              </div>

              <button
                className="profile-edit-button"
                onClick={openEditModal}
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
                <strong>Regular User</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Account settings */}
        <div className="profile-card profile-settings-card">
          <div className="profile-section-heading">
            <div>
              <h2>Account Settings</h2>
              <p>Manage your account security and preferences.</p>
            </div>

            <Settings size={21} />
          </div>

          <div className="profile-setting-row">
            <div className="profile-setting-icon">
              <LockKeyhole size={19} />
            </div>

            <div className="profile-setting-text">
              <strong>Password & Security</strong>
              <span>Manage your account password.</span>
            </div>

            <button
              className="profile-setting-button"
              onClick={() => {
                setPasswordNotice('')
                setIsPasswordOpen(true)
              }}
            >
              Manage
            </button>
          </div>

          <div className="profile-setting-row">
            <div className="profile-setting-icon">
              <Mail size={19} />
            </div>

            <div className="profile-setting-text">
              <strong>Email Address</strong>
              <span>Manage your registered email.</span>
            </div>

            <button
              className="profile-setting-button"
              onClick={openEmailModal}
            >
              Manage
            </button>
          </div>

          <div className="profile-setting-row">
            <div className="profile-setting-icon">
              <LogOut size={19} />
            </div>

            <div className="profile-setting-text">
              <strong>Logout</strong>
              <span>Sign out from your account.</span>
            </div>

            <button
              className="profile-setting-button"
              onClick={() => setIsLogoutOpen(true)}
            >
              Logout
            </button>
          </div>

          <div className="profile-setting-row">
            <div className="profile-setting-icon profile-delete-icon">
              <X size={19} />
            </div>

            <div className="profile-setting-text">
              <strong>Delete Account</strong>
              <span>Permanently delete your account.</span>
            </div>

            <button
              className="profile-delete-button"
              onClick={() => setIsDeleteOpen(true)}
            >
              Delete
            </button>
          </div>
        </div>

        {/* Edit profile modal */}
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
                  <h2>Edit Profile</h2>
                  <p>Update your personal information.</p>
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

        {/* Password management modal */}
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
                  <p>Update your account password.</p>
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
                {passwordField(
                  'Current Password',
                  'currentPassword',
                  'current'
                )}

                {passwordField(
                  'New Password',
                  'newPassword',
                  'new'
                )}

                {passwordField(
                  'Confirm New Password',
                  'confirmPassword',
                  'confirm'
                )}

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

        {/* Email management modal */}
        {isEmailOpen && (
          <div
            className="profile-modal-overlay"
            onClick={() => setIsEmailOpen(false)}
          >
            <div
              className="profile-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="profile-modal-header">
                <div>
                  <h2>Manage Email Address</h2>
                  <p>Update your registered email address.</p>
                </div>

                <button
                  className="profile-modal-close"
                  onClick={() => setIsEmailOpen(false)}
                  type="button"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={saveEmail}>
                <div className="profile-modal-field">
                  <label>Current Email Address</label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                  />
                </div>

                <div className="profile-modal-field">
                  <label>New Email Address</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(event) => setNewEmail(event.target.value)}
                    placeholder="Enter new email address"
                    required
                  />
                </div>

                <div className="profile-modal-actions">
                  <button
                    type="button"
                    className="profile-cancel-button"
                    onClick={() => setIsEmailOpen(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="profile-save-button"
                  >
                    Save Email
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Logout confirmation modal */}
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
                    Are you sure you want to logout from your account?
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
                  onClick={() => {
                    setIsLogoutOpen(false)
                    logout()
                    navigate('/login', { replace: true })
                  }}
                >
                  Confirm Logout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete account confirmation modal */}
        {isDeleteOpen && (
          <div
            className="profile-modal-overlay"
            onClick={() => setIsDeleteOpen(false)}
          >
            <div
              className="profile-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="profile-modal-header">
                <div>
                  <h2>Delete Account</h2>
                  <p>This action cannot be undone.</p>
                </div>

                <button
                  className="profile-modal-close"
                  onClick={() => setIsDeleteOpen(false)}
                  type="button"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="profile-delete-warning">
                Are you sure you want to permanently delete your account?
                Your profile and account data will be removed.
              </div>

              <div className="profile-modal-field">
                <label>Current Password</label>

                <div className="profile-password-input">
                  <input
                    type={showPasswords.delete ? 'text' : 'password'}
                    value={deletePassword}
                    onChange={(event) =>
                      setDeletePassword(event.target.value)
                    }
                    placeholder="Enter your current password"
                    required
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords((previous) => ({
                        ...previous,
                        delete: !previous.delete,
                      }))
                    }
                  >
                    {showPasswords.delete ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {deleteError && (
                <p className="auth-error">{deleteError}</p>
              )}

              <div className="profile-modal-actions">
                <button
                  type="button"
                  className="profile-cancel-button"
                  onClick={() => {
                    setDeletePassword('')
                    setDeleteError('')
                    setIsDeleteOpen(false)
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="profile-delete-button"
                  onClick={handleDeleteAccount}
                  disabled={isDeleting || !deletePassword}
                >
                  {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default Profile
