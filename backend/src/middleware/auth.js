const jwt = require('jsonwebtoken');
const SecurityIncident = require('../models/SecurityIncident');

// Verify access token from Authorization header
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No access token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    // Check IP mismatch — task requirement: record incident if IP changed
    const requestIp = req.ip || req.connection.remoteAddress;
    if (decoded.ip && decoded.ip !== requestIp) {
      await SecurityIncident.create({
        type: 'ip-mismatch',
        ip: requestIp,
        userAgent: req.headers['user-agent'] || '',
        userId: decoded.userId,
        details: `Token IP: ${decoded.ip}, Request IP: ${requestIp}`,
      });
      return res.status(401).json({ message: 'IP mismatch — please log in again' });
    }

    req.user = { userId: decoded.userId, role: decoded.role };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired access token' });
  }
};

// Only allow admins
const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Optional auth — attaches user if token present, but does not block the request
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return next();

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = { userId: decoded.userId, role: decoded.role };
  } catch {
    // ignore invalid tokens for optional auth
  }
  next();
};

module.exports = { verifyToken, requireAdmin, optionalAuth };
