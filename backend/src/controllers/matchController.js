const Match = require('../models/Match');
const User = require('../models/User');
const { rollDice } = require('../services/gameService');

// GET /api/matches — lobby page (filterable, paginated)
const getMatches = async (req, res) => {
  try {
    const { page = 1, limit = 10, rounds, straightsAllowed, timeControl, status = 'waiting' } = req.query;

    const filter = { status };
    if (rounds) filter['variant.rounds'] = Number(rounds);
    if (timeControl) filter['variant.timeControl'] = Number(timeControl);
    if (straightsAllowed !== undefined) filter['variant.straightsAllowed'] = straightsAllowed === 'true';

    const total = await Match.countDocuments(filter);
    const matches = await Match.find(filter)
      .populate('players.userId', 'username profileImageUrl eloRating')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ matches, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/matches/recent — for homepage (top N in-progress or most recent)
const getRecentMatches = async (req, res) => {
  try {
    const { limit = 5 } = req.query;
    let matches = await Match.find({ status: 'in-progress' })
      .populate('players.userId', 'username profileImageUrl')
      .sort({ startedAt: -1 })
      .limit(Number(limit));

    if (matches.length < limit) {
      const extra = await Match.find({ status: { $ne: 'in-progress' } })
        .populate('players.userId', 'username profileImageUrl')
        .sort({ createdAt: -1 })
        .limit(Number(limit) - matches.length);
      matches = [...matches, ...extra];
    }

    res.json(matches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/matches/:id
const getMatchById = async (req, res) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('players.userId', 'username profileImageUrl eloRating')
      .populate('tournamentId', 'title');

    if (!match) return res.status(404).json({ message: 'Match not found' });

    // Only return the requesting user's own dice — others are hidden
    const matchObj = match.toObject();
    const requesterId = req.user?.userId;

    if (matchObj.gameState?.rolls && requesterId) {
      const filtered = {};
      Object.keys(matchObj.gameState.rolls).forEach((uid) => {
        if (uid === String(requesterId)) filtered[uid] = matchObj.gameState.rolls[uid];
        // else: don't reveal other players' rolls
      });
      matchObj.gameState.rolls = filtered;
    } else if (matchObj.gameState?.rolls) {
      matchObj.gameState.rolls = {}; // anonymous viewers see nothing
    }

    res.json(matchObj);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/matches — create a new game room
const createMatch = async (req, res) => {
  try {
    const { maxPlayers, variant, buyIn, eloRange } = req.body;
    const userId = req.user.userId;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.points < buyIn) {
      return res.status(400).json({ message: 'Not enough points for buy-in' });
    }

    const match = await Match.create({
      maxPlayers,
      variant,
      buyIn,
      eloRange,
      players: [{ userId, pointsAtStart: user.points, isAnonymous: false }],
    });

    // Reserve buy-in points
    user.points -= buyIn;
    // Store reserved points in gameState.stacks
    match.gameState.stacks[String(userId)] = buyIn;
    await match.save();
    await user.save();

    res.status(201).json(match);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/matches/:id/join
const joinMatch = async (req, res) => {
  try {
    const userId = req.user.userId;
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });
    if (match.status !== 'waiting') return res.status(400).json({ message: 'Match already started' });

    const alreadyIn = match.players.some((p) => String(p.userId) === userId);
    if (alreadyIn) return res.status(400).json({ message: 'Already in this match' });
    if (match.players.length >= match.maxPlayers) return res.status(400).json({ message: 'Match is full' });

    const user = await User.findById(userId);
    if (user.points < match.buyIn) return res.status(400).json({ message: 'Not enough points for buy-in' });

    // Check Elo range
    const tc = `tc${match.variant.timeControl}`;
    const userElo = user.eloRating[tc] || 1000;
    if (userElo < match.eloRange.min || userElo > match.eloRange.max) {
      return res.status(400).json({ message: 'Your Elo is outside the allowed range for this game' });
    }

    match.players.push({ userId, pointsAtStart: user.points, isAnonymous: false });
    match.gameState.stacks[String(userId)] = match.buyIn;
    user.points -= match.buyIn;

    // Auto-start when full
    if (match.players.length === match.maxPlayers) {
      match.status = 'in-progress';
      match.startedAt = new Date();
      match.gameState.currentRound = 1;
      match.gameState.phase = 'rolling';

      // Roll initial dice for all players
      match.players.forEach((p) => {
        if (p.userId) {
          match.gameState.rolls[String(p.userId)] = rollDice(5);
          match.gameState.holds[String(p.userId)] = [false, false, false, false, false];
          match.gameState.bets[String(p.userId)] = null;
        }
      });
    }

    await match.save();
    await user.save();

    res.json(match);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/matches/:id/leave — only allowed before game starts
const leaveMatch = async (req, res) => {
  try {
    const userId = req.user.userId;
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });
    if (match.status !== 'waiting') return res.status(400).json({ message: 'Cannot leave a game in progress' });

    match.players = match.players.filter((p) => String(p.userId) !== userId);
    delete match.gameState.stacks[String(userId)];

    // Refund buy-in
    const user = await User.findById(userId);
    user.points += match.buyIn;
    await user.save();
    await match.save();

    res.json({ message: 'Left the match' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getMatches, getRecentMatches, getMatchById, createMatch, joinMatch, leaveMatch };
