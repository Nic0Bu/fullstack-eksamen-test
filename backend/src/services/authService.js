const jwt = require('jsonwebtoken');

// Access token expires in 15 minutes, contains userId, role, and request IP
const generateAccessToken = (userId, role, ip) => {
  return jwt.sign(
    { userId, role, ip },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );
};

// Refresh token expires in 7 days
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
};

const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

module.exports = { generateAccessToken, generateRefreshToken, verifyRefreshToken };
