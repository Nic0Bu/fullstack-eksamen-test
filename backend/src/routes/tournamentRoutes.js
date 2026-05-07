const express = require('express');
const router = express.Router();
const { verifyToken, requireAdmin } = require('../middleware/auth');
const {
  getTournaments, getUpcomingTournaments, getTournamentById,
  createTournament, editTournament,
  joinTournament, leaveTournament,
  cancelTournament, deleteTournament,
  startTournament, nextRound,
} = require('../controllers/tournamentController');

router.get('/', getTournaments);
router.get('/upcoming', getUpcomingTournaments);
router.get('/:id', getTournamentById);

router.post('/', verifyToken, requireAdmin, createTournament);
router.put('/:id', verifyToken, requireAdmin, editTournament);
router.post('/:id/join', verifyToken, joinTournament);
router.post('/:id/leave', verifyToken, leaveTournament);
router.patch('/:id/cancel', verifyToken, requireAdmin, cancelTournament);
router.delete('/:id', verifyToken, requireAdmin, deleteTournament);
router.post('/:id/start', verifyToken, requireAdmin, startTournament);
router.post('/:id/next-round', verifyToken, requireAdmin, nextRound);

module.exports = router;
