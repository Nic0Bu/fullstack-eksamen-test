const rateLimit = require('express-rate-limit');
const SecurityIncident = require('../models/SecurityIncident');

// General API rate limiter — 100 requests per minute
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: async (req, res) => {
    // Record the incident for the admin dashboard
    await SecurityIncident.create({
      type: 'rate-limit',
      ip: req.ip || '',
      userAgent: req.headers['user-agent'] || '',
      userId: req.user?.userId || null,
      details: `Rate limit exceeded on ${req.method} ${req.originalUrl}`,
    }).catch(() => {}); // don't let DB failure break the response

    res.status(429).json({ message: 'Too many requests, please try again later' });
  },
});

// Stricter limiter for auth routes to prevent brute force
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many auth attempts, please try again in 15 minutes' },
});

module.exports = { apiLimiter, authLimiter };
