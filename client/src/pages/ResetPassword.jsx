import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { resetUserPassword } from '../services/authService'

function ResetPassword() {
  // Get reset token and email from the email link
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const email = searchParams.get('email')

  // Store new password and form messages
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Submit new password to the backend
  const handleSubmit = async (e) => {
    e.preventDefault()

    setMessage('')
    setError('')

    // Check whether both passwords match
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const data = await resetUserPassword({
        token,
        email,
        newPassword,
      })

      setMessage(data.message)
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to reset password. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Reset Password</h1>

        <p>Enter your new password below.</p>

        {/* Show an error if the reset link is incomplete */}
        {!token || !email ? (
          <div className="auth-error">
            Invalid password reset link. Please request a new link.
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* New password field */}
            <div className="auth-form-group">
              <label htmlFor="newPassword">New Password</label>

              <input
                id="newPassword"
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>

            {/* Confirm new password field */}
            <div className="auth-form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>

              <input
                id="confirmPassword"
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>

            {/* Display success or error messages */}
            {message && <div className="auth-success">{message}</div>}
            {error && <div className="auth-error">{error}</div>}

            {/* Submit new password */}
            {!message && (
              <button
                type="submit"
                className="auth-submit-button"
                disabled={loading}
              >
                {loading ? 'Updating...' : 'Reset Password'}
              </button>
            )}
          </form>
        )}

        {/* Return to login after password reset */}
        <div className="auth-footer">
          <Link to="/login">Back to Login</Link>
        </div>
      </div>
    </div>
  )
}

export default ResetPassword