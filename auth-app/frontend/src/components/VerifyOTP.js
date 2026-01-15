import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import './Auth.css';

function VerifyOTP() {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const { email, name, password, fromLogin } = location.state || {};

  // Redirect if no email provided
  React.useEffect(() => {
    if (!email) {
      navigate('/signup');
    }
  }, [email, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/api/auth/verify-otp', {
        email,
        otp,
        name,
        password
      });

      // Store token and user data
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      // Show success message
      setSuccess('Verification successful! Redirecting...');

      // Navigate to dashboard after 1 second
      setTimeout(() => {
        navigate('/dashboard');
      }, 1000);

    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError('');
    setSuccess('');
    setResending(true);

    try {
      await axios.post('http://localhost:5000/api/auth/resend-otp', { email });
      setSuccess('New OTP sent to your email!');
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>Verify Email</h2>
        <p>Enter the 6-digit code sent to:</p>
        <p style={{ fontWeight: 'bold', color: '#667eea', marginBottom: '20px' }}>{email}</p>
        
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>OTP Code</label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              maxLength="6"
              pattern="\d{6}"
              placeholder="000000"
              required
              autoFocus
            />
          </div>

          <button type="submit" disabled={loading || resending}>
            {loading ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '10px' }}>
            Didn't receive the code?
          </p>
          <button 
            onClick={handleResendOTP} 
            disabled={resending || loading}
            style={{ 
              background: 'transparent', 
              color: '#667eea',
              border: 'none',
              textDecoration: 'underline',
              cursor: 'pointer',
              padding: '5px',
              fontSize: '14px',
              fontWeight: '600'
            }}
          >
            {resending ? 'Sending...' : 'Resend OTP'}
          </button>
        </div>

        {fromLogin && (
          <p className="auth-link" style={{ marginTop: '20px' }}>
            <a href="/login">← Back to Login</a>
          </p>
        )}
      </div>
    </div>
  );
}

export default VerifyOTP;