const express = require('express');
const router = express.Router();
const { verifyToken, optionalAuth } = require('../middleware/auth');
const { getMatches, getRecentMatches, getMatchById, createMatch, joinMatch, leaveMatch } = require('../controllers/matchController');

router.get('/', getMatches);
router.get('/recent', getRecentMatches);
router.get('/:id', optionalAuth, getMatchById);
router.post('/', verifyToken, createMatch);
router.post('/:id/join', verifyToken, joinMatch);
router.post('/:id/leave', verifyToken, leaveMatch);

module.exports = router;
