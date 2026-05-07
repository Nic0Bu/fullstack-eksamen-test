const express = require('express');
const router = express.Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { getDashboard, getSecurityIncidents } = require('../controllers/adminController');

router.use(verifyToken, requireAdmin);

router.get('/dashboard', getDashboard);
router.get('/security-incidents', getSecurityIncidents);

module.exports = router;
