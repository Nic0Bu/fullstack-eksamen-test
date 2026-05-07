const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
  {
    // List of players in the game (up to maxPlayers)
    players: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        isAnonymous: { type: Boolean, default: false },
        pointsAtStart: { type: Number, default: 0 }, // snapshot of user's points when they joined
      },
    ],
    maxPlayers: {
      type: Number,
      enum: [2, 3, 5],
      default: 2,
    },
    variant: {
      rounds: { type: Number, enum: [3, 5, 7], default: 3 }, // in-game rounds (phases)
      straightsAllowed: { type: Boolean, default: true },
      timeControl: { type: Number, enum: [10, 30, 90], default: 30 }, // total seconds per player per game
    },
    buyIn: {
      type: Number,
      enum: [1, 10, 50],
      default: 1,
    },
    eloRange: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 9999 },
    },
    status: {
      type: String,
      enum: ['waiting', 'in-progress', 'completed'],
      default: 'waiting',
    },
    // Full game state — stored so page reloads can restore state
    gameState: {
      currentRound: { type: Number, default: 0 },
      phase: { type: String, enum: ['rolling', 'betting', 'reveal', 'round-end'], default: 'rolling' },
      // rolls[userId] = array of 5 die values (only visible to that player and backend)
      rolls: { type: mongoose.Schema.Types.Mixed, default: {} },
      // holds[userId] = array of 5 booleans indicating which dice are held
      holds: { type: mongoose.Schema.Types.Mixed, default: {} },
      // bets[userId] = { amount, action: 'bet'|'match'|'fold'|'raise' }
      bets: { type: mongoose.Schema.Types.Mixed, default: {} },
      pot: { type: Number, default: 0 },
      highestBet: { type: Number, default: 0 },
      // stack[userId] = points the player has in this game (starts at buyIn)
      stacks: { type: mongoose.Schema.Types.Mixed, default: {} },
      roundResults: { type: mongoose.Schema.Types.Mixed, default: [] }, // history of each round
    },
    outcome: {
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      isDraw: { type: Boolean, default: false },
      // How many points each player ended with
      finalStacks: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    // If this match is part of a tournament
    tournamentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', default: null },
    tournamentRound: { type: Number, default: null },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Match', matchSchema);
