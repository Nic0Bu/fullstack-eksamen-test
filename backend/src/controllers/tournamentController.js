const Tournament = require('../models/Tournament');
const Match = require('../models/Match');
const User = require('../models/User');

// GET /api/tournaments — list with pagination, sorting, searching
const getTournaments = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', sortBy = 'startDate', sortDir = 'asc', status } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (search.length >= 3) filter.title = new RegExp(search, 'i');

    const sortOrder = sortDir === 'desc' ? -1 : 1;
    const allowedSorts = { startDate: 'startDate', title: 'title', players: 'participants' };
    const sortField = allowedSorts[sortBy] || 'startDate';

    const total = await Tournament.countDocuments(filter);
    const tournaments = await Tournament.find(filter)
      .populate('createdBy', 'username')
      .populate('winner', 'username profileImageUrl')
      .sort({ [sortField]: sortOrder })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ tournaments, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/tournaments/upcoming — for homepage (5 upcoming)
const getUpcomingTournaments = async (req, res) => {
  try {
    const tournaments = await Tournament.find({ status: 'upcoming', startDate: { $gte: new Date() } })
      .populate('createdBy', 'username')
      .sort({ startDate: 1 })
      .limit(5);
    res.json(tournaments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/tournaments/:id
const getTournamentById = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('createdBy', 'username profileImageUrl')
      .populate('participants', 'username profileImageUrl eloRating')
      .populate('winner', 'username profileImageUrl')
      .populate({ path: 'bracket.matches', populate: { path: 'players.userId', select: 'username' } });

    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });

    // Populate standings user info
    const populated = await Tournament.populate(tournament, {
      path: 'standings.userId',
      select: 'username profileImageUrl',
    });

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/tournaments — admin creates tournament
const createTournament = async (req, res) => {
  try {
    const { title, description, startDate, variant, tournamentRounds, maxPlayers, buyIn, eloRange, trophy, prizePoints } = req.body;

    const tournament = await Tournament.create({
      title,
      description,
      startDate,
      variant,
      tournamentRounds,
      maxPlayers,
      buyIn: buyIn || 0,
      eloRange: eloRange || { min: 0, max: 9999 },
      trophy: trophy || { title: '', imageUrl: '' },
      prizePoints: prizePoints || 500,
      createdBy: req.user.userId,
    });

    res.status(201).json(tournament);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/tournaments/:id — admin edit tournament
const editTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });
    if (tournament.status !== 'upcoming') return res.status(400).json({ message: 'Cannot edit a started tournament' });

    const allowed = ['title', 'description', 'startDate', 'variant', 'tournamentRounds', 'maxPlayers', 'buyIn', 'eloRange', 'trophy', 'prizePoints'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) tournament[key] = req.body[key];
    }
    await tournament.save();

    res.json(tournament);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/tournaments/:id/join
const joinTournament = async (req, res) => {
  try {
    const userId = req.user.userId;
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });
    if (tournament.status !== 'upcoming') return res.status(400).json({ message: 'Tournament already started' });
    if (tournament.participants.length >= tournament.maxPlayers) return res.status(400).json({ message: 'Tournament is full' });

    const alreadyIn = tournament.participants.some((p) => String(p) === userId);
    if (alreadyIn) return res.status(400).json({ message: 'Already joined' });

    const user = await User.findById(userId);
    if (tournament.buyIn > 0 && user.points < tournament.buyIn) {
      return res.status(400).json({ message: 'Not enough points for buy-in' });
    }

    tournament.participants.push(userId);
    // Add to standings
    tournament.standings.push({ userId, points: 0, wins: 0, losses: 0 });

    if (tournament.buyIn > 0) {
      user.points -= tournament.buyIn;
      await user.save();
    }

    await tournament.save();
    res.json({ message: 'Joined tournament' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/tournaments/:id/leave
const leaveTournament = async (req, res) => {
  try {
    const userId = req.user.userId;
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });

    tournament.participants = tournament.participants.filter((p) => String(p) !== userId);
    tournament.standings = tournament.standings.filter((s) => String(s.userId) !== userId);
    await tournament.save();

    // Refund buy-in if tournament hasn't started
    if (tournament.status === 'upcoming' && tournament.buyIn > 0) {
      await User.findByIdAndUpdate(userId, { $inc: { points: tournament.buyIn } });
    }

    res.json({ message: 'Left tournament' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/tournaments/:id/cancel — admin cancel
const cancelTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    );
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });
    res.json(tournament);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/tournaments/:id — admin delete
const deleteTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findByIdAndDelete(req.params.id);
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });
    res.json({ message: 'Tournament deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/tournaments/:id/start — admin starts the tournament (creates round 1 matches)
const startTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });
    if (tournament.status !== 'upcoming') return res.status(400).json({ message: 'Already started' });
    if (tournament.participants.length < 2) return res.status(400).json({ message: 'Need at least 2 players' });

    tournament.status = 'in-progress';
    tournament.currentRound = 1;

    // Create round 1 matches by randomly pairing players
    const shuffled = [...tournament.participants].sort(() => Math.random() - 0.5);
    const roundMatches = [];

    for (let i = 0; i < shuffled.length - 1; i += 2) {
      const match = await Match.create({
        maxPlayers: 2,
        variant: tournament.variant,
        buyIn: 0, // tournament manages points separately
        players: [
          { userId: shuffled[i], isAnonymous: false },
          { userId: shuffled[i + 1], isAnonymous: false },
        ],
        status: 'waiting',
        tournamentId: tournament._id,
        tournamentRound: 1,
      });
      roundMatches.push(match._id);
    }

    tournament.bracket.push({ round: 1, matches: roundMatches });
    await tournament.save();

    res.json(tournament);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/tournaments/:id/next-round — admin advances to next round
const nextRound = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id).populate('bracket.matches');
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });

    const currentRoundBracket = tournament.bracket.find((b) => b.round === tournament.currentRound);
    if (!currentRoundBracket) return res.status(400).json({ message: 'No current round bracket found' });

    // Check all matches are completed
    const allDone = currentRoundBracket.matches.every((m) => m.status === 'completed');
    if (!allDone) return res.status(400).json({ message: 'Not all matches in current round are completed' });

    // Update standings based on round results
    for (const match of currentRoundBracket.matches) {
      if (match.outcome?.winner) {
        const winnerId = String(match.outcome.winner);
        const standing = tournament.standings.find((s) => String(s.userId) === winnerId);
        if (standing) { standing.points += 3; standing.wins += 1; }

        match.players.forEach((p) => {
          if (p.userId && String(p.userId) !== winnerId) {
            const ls = tournament.standings.find((s) => String(s.userId) === String(p.userId));
            if (ls) ls.losses += 1;
          }
        });
      }
    }

    if (tournament.currentRound >= tournament.tournamentRounds) {
      // Tournament over — find winner (highest points in standings)
      const sorted = [...tournament.standings].sort((a, b) => b.points - a.points);
      tournament.winner = sorted[0]?.userId;
      tournament.status = 'completed';

      // Award prize points and trophy
      if (tournament.winner) {
        await User.findByIdAndUpdate(tournament.winner, {
          $inc: { points: tournament.prizePoints },
          $push: { trophies: { title: tournament.trophy.title || tournament.title, imageUrl: tournament.trophy.imageUrl || '', wonAt: new Date() } },
        });
      }
    } else {
      // Create next round matches
      tournament.currentRound += 1;
      const shuffled = [...tournament.participants].sort(() => Math.random() - 0.5);
      const roundMatches = [];

      for (let i = 0; i < shuffled.length - 1; i += 2) {
        const match = await Match.create({
          maxPlayers: 2,
          variant: tournament.variant,
          buyIn: 0,
          players: [
            { userId: shuffled[i], isAnonymous: false },
            { userId: shuffled[i + 1], isAnonymous: false },
          ],
          status: 'waiting',
          tournamentId: tournament._id,
          tournamentRound: tournament.currentRound,
        });
        roundMatches.push(match._id);
      }
      tournament.bracket.push({ round: tournament.currentRound, matches: roundMatches });
    }

    await tournament.save();
    res.json(tournament);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getTournaments,
  getUpcomingTournaments,
  getTournamentById,
  createTournament,
  editTournament,
  joinTournament,
  leaveTournament,
  cancelTournament,
  deleteTournament,
  startTournament,
  nextRound,
};
