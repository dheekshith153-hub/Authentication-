const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user still exists and is verified
    const user = await pool.query(
      'SELECT id, name, email, is_verified FROM users WHERE id = $1',
      [verified.userId]
    );

    if (user.rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (!user.rows[0].is_verified) {
      return res.status(403).json({ message: 'Email not verified.' });
    }

    req.user = user.rows[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired. Please login again.' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(403).json({ message: 'Invalid token.' });
    }
    return res.status(500).json({ message: 'Server error during authentication.' });
  }
};

module.exports = authenticateToken;