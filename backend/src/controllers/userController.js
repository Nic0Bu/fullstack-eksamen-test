const User = require('../models/User');
const Match = require('../models/Match');
const { grantWeeklyPoints } = require('../services/gameService');

// GET /api/users — admin: list/search all users
const getAllUsers = async (req, res) => {
  try {
    const { search = '', page = 1, limit = 20 } = req.query;
    const query = search
      ? { $or: [{ username: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }] }
      : {};

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('-password -refreshTokens -emailVerificationCode -emailVerificationExpires')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    res.json({ users, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/leaderboard
const getLeaderboard = async (req, res) => {
  try {
    const { tc = 'tc30' } = req.query; // tc10, tc30, tc90
    const sortField = `eloRating.${tc}`;
    const users = await User.find({ isBanned: false })
      .select('username profileImageUrl eloRating')
      .sort({ [sortField]: -1 })
      .limit(50);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/activity — homepage stat: active players + games this week
const getActivity = async (req, res) => {
  try {
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const activeGames = await Match.countDocuments({ status: 'in-progress' });
    const gamesThisWeek = await Match.countDocuments({ createdAt: { $gte: oneWeekAgo } });

    // Count unique players who played in last week
    const recentMatches = await Match.find({ createdAt: { $gte: oneWeekAgo } }).select('players');
    const playerSet = new Set();
    recentMatches.forEach((m) => m.players.forEach((p) => p.userId && playerSet.add(String(p.userId))));

    res.json({ activeGames, gamesThisWeek, activePlayers: playerSet.size });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/:id
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      '-password -refreshTokens -emailVerificationCode -emailVerificationExpires'
    );
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Grant weekly points if due
    await grantWeeklyPoints(user);

    // Only show email to the user themselves or admins
    const isOwnerOrAdmin = req.user?.userId === String(user._id) || req.user?.role === 'admin';
    const userData = user.toObject();
    if (!isOwnerOrAdmin) delete userData.email;

    // Recent games (paginated)
    const { page = 1, limit = 5 } = req.query;
    const recentMatches = await Match.find({
      'players.userId': user._id,
      status: 'completed',
    })
      .sort({ endedAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .select('variant status outcome startedAt endedAt players');

    // Stats: wins/losses in last month
    const oneMonthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const monthMatches = await Match.find({
      'players.userId': user._id,
      status: 'completed',
      endedAt: { $gte: oneMonthAgo },
    }).select('outcome');

    const wins = monthMatches.filter((m) => String(m.outcome?.winner) === String(user._id)).length;
    const losses = monthMatches.length - wins;

    const totalGames = await Match.countDocuments({ 'players.userId': user._id, status: 'completed' });

    res.json({
      user: userData,
      recentMatches,
      stats: { wins, losses, totalGames },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/users/:id — update profile fields
const updateUser = async (req, res) => {
  try {
    const { userId, role } = req.user;
    const targetId = req.params.id;

    if (String(userId) !== targetId && role !== 'admin') {
      return res.status(403).json({ message: 'Not allowed' });
    }

    const allowed = ['username', 'bio', 'age', 'appearance'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    // Allow password change only for the user themselves
    if (req.body.password && String(userId) === targetId) {
      const user = await User.findById(targetId);
      user.password = req.body.password; // pre-save hook will hash it
      Object.assign(user, updates);
      await user.save();
      return res.json({ message: 'Profile updated' });
    }

    const user = await User.findByIdAndUpdate(targetId, { $set: updates }, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({ message: 'Profile updated', user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/users/:id/avatar — upload profile image
const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { profileImageUrl: `/uploads/${req.file.filename}` },
      { new: true }
    );
    res.json({ profileImageUrl: user.profileImageUrl });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/users/:id/ban — admin toggle ban
const banUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('+refreshTokens');
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.isBanned = !user.isBanned;
    // Invalidate all refresh tokens when banning
    if (user.isBanned) user.refreshTokens = [];
    await user.save();

    res.json({ message: `User ${user.isBanned ? 'banned' : 'unbanned'}`, isBanned: user.isBanned });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/users/:id/make-admin — admin toggle admin role
const makeAdmin = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.role = user.role === 'admin' ? 'user' : 'admin';
    await user.save();

    res.json({ message: `Role set to ${user.role}`, role: user.role });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getAllUsers, getLeaderboard, getActivity, getUserById, updateUser, uploadAvatar, banUser, makeAdmin };
