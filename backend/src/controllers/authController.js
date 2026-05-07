const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../services/authService');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/emailService');

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { username, email, password, age } = req.body;

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return res.status(409).json({ message: 'Username or email already taken' });
    }

    const code = uuidv4();
    const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    const user = await User.create({
      username,
      email,
      password,
      age,
      emailVerificationCode: code,
      emailVerificationExpires: expires,
    });

    await sendVerificationEmail(email, code);

    res.status(201).json({ message: 'Registered! Check your email to verify your account.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/verify-email
const verifyEmail = async (req, res) => {
  try {
    const { code } = req.body;

    const user = await User.findOne({
      emailVerificationCode: code,
      emailVerificationExpires: { $gt: Date.now() },
    }).select('+emailVerificationCode +emailVerificationExpires');

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification code' });
    }

    user.isEmailVerified = true;
    user.emailVerificationCode = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.json({ message: 'Email verified! You can now log in.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/resend-verification
const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email }).select('+emailVerificationCode +emailVerificationExpires');

    if (!user || user.isEmailVerified) {
      return res.status(400).json({ message: 'No pending verification for this email' });
    }

    const code = uuidv4();
    user.emailVerificationCode = code;
    user.emailVerificationExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    await sendVerificationEmail(email, code);
    res.json({ message: 'Verification email resent' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password +refreshTokens');
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ message: 'Invalid email or password' });

    if (!user.isEmailVerified) {
      return res.status(403).json({ message: 'Please verify your email before logging in' });
    }

    if (user.isBanned) {
      return res.status(403).json({ message: 'Your account has been banned' });
    }

    const ip = req.ip || req.connection.remoteAddress;
    const accessToken = generateAccessToken(user._id, user.role, ip);
    const refreshToken = generateRefreshToken(user._id);

    // Store refresh token in DB (so we can invalidate it on logout/ban)
    user.refreshTokens.push({ token: refreshToken });
    // Keep only last 5 refresh tokens to prevent unbounded growth
    if (user.refreshTokens.length > 5) {
      user.refreshTokens = user.refreshTokens.slice(-5);
    }
    await user.save();

    // Send refresh token in httpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.json({
      accessToken,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        profileImageUrl: user.profileImageUrl,
        appearance: user.appearance,
        points: user.points,
        eloRating: user.eloRating,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/refresh
const refreshAccessToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) return res.status(401).json({ message: 'No refresh token' });

    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.userId).select('+refreshTokens');
    if (!user) return res.status(401).json({ message: 'User not found' });

    const tokenExists = user.refreshTokens.some((t) => t.token === token);
    if (!tokenExists) return res.status(401).json({ message: 'Refresh token revoked' });

    const ip = req.ip || req.connection.remoteAddress;
    const newAccessToken = generateAccessToken(user._id, user.role, ip);

    res.json({ accessToken: newAccessToken });
  } catch (err) {
    res.status(401).json({ message: 'Invalid refresh token' });
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      const user = await User.findById(req.user.userId).select('+refreshTokens');
      if (user) {
        user.refreshTokens = user.refreshTokens.filter((t) => t.token !== token);
        await user.save();
      }
    }
    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email }).select('+emailVerificationCode +emailVerificationExpires');
    // Always respond the same way so we don't leak whether the email exists
    if (!user) return res.json({ message: 'If that email exists, a reset link has been sent' });

    const code = uuidv4();
    user.emailVerificationCode = code;
    user.emailVerificationExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    await sendPasswordResetEmail(email, code);
    res.json({ message: 'If that email exists, a reset link has been sent' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { code, password } = req.body;

    const user = await User.findOne({
      emailVerificationCode: code,
      emailVerificationExpires: { $gt: Date.now() },
    }).select('+emailVerificationCode +emailVerificationExpires');

    if (!user) return res.status(400).json({ message: 'Invalid or expired reset code' });

    user.password = password;
    user.emailVerificationCode = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { register, verifyEmail, resendVerification, login, refreshAccessToken, logout, forgotPassword, resetPassword };
