const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sendOTPEmail } = require('../utils/emailService');

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Signup - Send OTP
exports.signup = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    // Check if user already exists
    const userExists = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (userExists.rows.length > 0) {
      // Check if user is verified
      if (userExists.rows[0].is_verified) {
        return res.status(400).json({ message: 'User already exists. Please login.' });
      } else {
        // User exists but not verified - delete old OTPs and send new one
        await pool.query('DELETE FROM otp_codes WHERE email = $1', [email]);
        
        const otp = generateOTP();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await pool.query(
          'INSERT INTO otp_codes (email, otp_code, expires_at) VALUES ($1, $2, $3)',
          [email, otp, expiresAt]
        );

        await sendOTPEmail(email, otp);

        return res.status(200).json({ 
          message: 'Account exists but not verified. New OTP sent to email.',
          tempData: { name, email, password }
        });
      }
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Save OTP to database
    await pool.query(
      'INSERT INTO otp_codes (email, otp_code, expires_at) VALUES ($1, $2, $3)',
      [email, otp, expiresAt]
    );

    // Send OTP email
    const emailSent = await sendOTPEmail(email, otp);

    if (!emailSent) {
      return res.status(500).json({ message: 'Failed to send OTP email' });
    }

    res.status(200).json({ 
      message: 'OTP sent to email',
      tempData: { name, email, password }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Verify OTP and Register User
exports.verifyOTP = async (req, res) => {
  const { email, otp, name, password } = req.body;

  try {
    // Check OTP
    const otpRecord = await pool.query(
      'SELECT * FROM otp_codes WHERE email = $1 AND otp_code = $2 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [email, otp]
    );

    if (otpRecord.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Check if user already exists (for re-verification case)
    const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    let userId;
    if (existingUser.rows.length > 0) {
      // User exists but wasn't verified - just update verification status
      await pool.query(
        'UPDATE users SET is_verified = $1 WHERE email = $2',
        [true, email]
      );
      userId = existingUser.rows[0].id;
    } else {
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Register new user
      const newUser = await pool.query(
        'INSERT INTO users (name, email, password, is_verified) VALUES ($1, $2, $3, $4) RETURNING id, name, email',
        [name, email, hashedPassword, true]
      );
      userId = newUser.rows[0].id;
    }

    // Delete used OTP
    await pool.query('DELETE FROM otp_codes WHERE email = $1', [email]);

    // Get user data
    const user = await pool.query(
      'SELECT id, name, email FROM users WHERE id = $1',
      [userId]
    );

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.rows[0].id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'Registration successful',
      user: user.rows[0],
      token
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Login - CRITICAL FIX: Redirect unverified users to OTP verification
exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Check if user exists
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (user.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Verify password first
    const isMatch = await bcrypt.compare(password, user.rows[0].password);

    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // ⚠️ CRITICAL: Check if user is verified AFTER password check
    if (!user.rows[0].is_verified) {
      // Delete old OTPs
      await pool.query('DELETE FROM otp_codes WHERE email = $1', [email]);

      // Generate new OTP for unverified user
      const otp = generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await pool.query(
        'INSERT INTO otp_codes (email, otp_code, expires_at) VALUES ($1, $2, $3)',
        [email, otp, expiresAt]
      );

      // Send new OTP
      await sendOTPEmail(email, otp);

      return res.status(403).json({ 
        message: 'Email not verified. A new OTP has been sent to your email.',
        emailVerificationRequired: true,
        email: email,
        name: user.rows[0].name  // Send name for OTP page
      });
    }

    // Generate JWT token only for verified users
    const token = jwt.sign(
      { userId: user.rows[0].id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      message: 'Login successful',
      user: {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email
      },
      token
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Resend OTP
exports.resendOTP = async (req, res) => {
  const { email } = req.body;

  try {
    // Check if user exists
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (user.rows.length === 0) {
      return res.status(400).json({ message: 'User not found' });
    }

    if (user.rows[0].is_verified) {
      return res.status(400).json({ message: 'Email already verified. Please login.' });
    }

    // Delete old OTPs
    await pool.query('DELETE FROM otp_codes WHERE email = $1', [email]);

    // Generate new OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query(
      'INSERT INTO otp_codes (email, otp_code, expires_at) VALUES ($1, $2, $3)',
      [email, otp, expiresAt]
    );

    // Send OTP email
    const emailSent = await sendOTPEmail(email, otp);

    if (!emailSent) {
      return res.status(500).json({ message: 'Failed to send OTP email' });
    }

    res.status(200).json({ message: 'New OTP sent to your email' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};