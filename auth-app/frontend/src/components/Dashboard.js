import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Auth.css';

function Dashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserData = async () => {
      const token = localStorage.getItem('token');
      
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        // Verify token with backend and get user data
        const response = await axios.get('http://localhost:5000/api/auth/profile', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        setUser(response.data.user);
      } catch (error) {
        console.error('Authentication error:', error);
        
        // Clear invalid token
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        // Show error message
        if (error.response?.data?.message) {
          setError(error.response.data.message);
        }
        
        // Redirect to login after 2 seconds
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h2>Loading...</h2>
          <p>Please wait while we verify your session.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <div className="error-message">{error}</div>
          <p>Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>Welcome to Dashboard</h2>
        {user && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '30px',
              borderRadius: '12px',
              marginBottom: '20px'
            }}>
              <h3 style={{ margin: '0 0 10px 0', fontSize: '24px' }}>
                Hello, {user.name}! 👋
              </h3>
              <p style={{ margin: '5px 0', fontSize: '16px' }}>
                📧 {user.email}
              </p>
              <p style={{ 
                margin: '10px 0 0 0', 
                fontSize: '14px',
                background: 'rgba(255,255,255,0.2)',
                padding: '5px 15px',
                borderRadius: '20px',
                display: 'inline-block'
              }}>
                ✓ Verified Account
              </p>
            </div>

            <div style={{ 
              background: '#f7fafc',
              padding: '20px',
              borderRadius: '12px',
              marginBottom: '20px',
              textAlign: 'left'
            }}>
              <h4 style={{ marginTop: 0, color: '#2d3748' }}>Account Information</h4>
              <p style={{ color: '#4a5568', margin: '10px 0' }}>
                <strong>User ID:</strong> {user.id}
              </p>
              <p style={{ color: '#4a5568', margin: '10px 0' }}>
                <strong>Status:</strong> <span style={{ color: '#48bb78' }}>Active & Verified</span>
              </p>
            </div>

            <button onClick={handleLogout} style={{ width: '100%' }}>
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;