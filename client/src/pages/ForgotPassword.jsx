import { useState } from 'react'
import { Link } from 'react-router-dom'
import { forgotUserPassword } from '../services/authService'

function ForgotPassword() {
  // Store email, loading state and API response messages
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Send password reset request to the backend
  const handleSubmit = async (e) => {
    e.preventDefault()

    setMessage('')
    setError('')
    setLoading(true)

    try {
      const data = await forgotUserPassword(email)
      setMessage(data.message)
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to process your request. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Forgot Password?</h1>

        <p>
          Enter your registered email address and we will send you
          a password reset link.
        </p>

        <form onSubmit={handleSubmit}>
          {/* Registered email address */}
          <div className="auth-form-group">
            <label htmlFor="email">Email Address</label>

            <input
              id="email"
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* Success and error messages */}
          {message && <div className="auth-success">{message}</div>}
          {error && <div className="auth-error">{error}</div>}

          {/* Submit password reset request */}
          <button
            type="submit"
            className="auth-submit-button"
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        {/* Return to login page */}
        <div className="auth-footer">
          Remember your password? <Link to="/login">Login</Link>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword