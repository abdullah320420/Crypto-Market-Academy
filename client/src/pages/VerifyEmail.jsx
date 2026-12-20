
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { verifyUserEmail } from '../services/authService'

function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState('verifying')
  const [message, setMessage] = useState('Verifying your email...')
  const hasVerified = useRef(false)

  useEffect(() => {
    if (hasVerified.current) return
    hasVerified.current = true

    const token = searchParams.get('token')
    const email = searchParams.get('email')

    if (!token || !email) {
      setStatus('error')
      setMessage('Invalid verification link.')
      return
    }

    const verify = async () => {
      try {
        const data = await verifyUserEmail(token, email)
        setStatus('success')
        setMessage(data.message)
      } catch (error) {
        setStatus('error')
        setMessage(
          error.response?.data?.message ||
          'Email verification failed. Please try again.'
        )
      }
    }

    verify()
  }, [searchParams])

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>
          {status === 'verifying'
            ? 'Verifying Email'
            : status === 'success'
              ? 'Email Verified!'
              : 'Verification Failed'}
        </h1>

        <p>{message}</p>

        {status === 'success' && (
          <div className="auth-footer">
            <Link to="/login">Go to Login</Link>
          </div>
        )}

        {status === 'error' && (
          <div className="auth-footer">
            <Link to="/register">Back to Registration</Link>
          </div>
        )}
      </div>
    </div>
  )
}

export default VerifyEmail
