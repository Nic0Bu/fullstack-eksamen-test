const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { verifyToken } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  register, verifyEmail, resendVerification,
  login, refreshAccessToken, logout,
  forgotPassword, resetPassword,
} = require('../controllers/authController');

const validate = (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

router.post('/register', authLimiter,
  [
    body('username').trim().isLength({ min: 2, max: 20 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('age').isInt({ min: 18 }),
  ],
  validate,
  register
);

router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);

router.post('/login', authLimiter,
  [body('email').isEmail(), body('password').notEmpty()],
  validate,
  login
);

router.post('/refresh', refreshAccessToken);
router.post('/logout', verifyToken, logout);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);

module.exports = router;
