const User = require('../models/User');
const Match = require('../models/Match');
const SecurityIncident = require('../models/SecurityIncident');

// GET /api/admin/dashboard
const getDashboard = async (req, res) => {
  try {
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [newUsers, activeGames, gamesThisWeek, securityIncidents] = await Promise.all([
      User.countDocuments({ createdAt: { $gte: oneWeekAgo } }),
      Match.countDocuments({ status: 'in-progress' }),
      Match.countDocuments({ createdAt: { $gte: oneWeekAgo } }),
      SecurityIncident.find({ createdAt: { $gte: oneWeekAgo } })
        .sort({ createdAt: -1 })
        .limit(100),
    ]);

    // Active players: unique players in matches this week
    const recentMatches = await Match.find({ createdAt: { $gte: oneWeekAgo } }).select('players');
    const playerSet = new Set();
    recentMatches.forEach((m) => m.players.forEach((p) => p.userId && playerSet.add(String(p.userId))));

    res.json({
      newUsers,
      activeGames,
      gamesThisWeek,
      activePlayers: playerSet.size,
      securityIncidents,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/admin/security-incidents
const getSecurityIncidents = async (req, res) => {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const filter = type ? { type } : {};

    const total = await SecurityIncident.countDocuments(filter);
    const incidents = await SecurityIncident.find(filter)
      .populate('userId', 'username email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ incidents, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getDashboard, getSecurityIncidents };
