const mongoose = require('mongoose');

const tournamentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: Date, required: true },
    // Game settings used for every match in this tournament
    variant: {
      straightsAllowed: { type: Boolean, required: true },
      rounds: { type: Number, enum: [3, 5, 7], required: true }, // in-game rounds per match
      timeControl: { type: Number, enum: [10, 30, 90], required: true },
    },
    // Number of tournament rounds (each round = all players play one match)
    tournamentRounds: { type: Number, required: true, min: 1, max: 10 },
    maxPlayers: { type: Number, required: true, min: 2, max: 64 },
    buyIn: { type: Number, enum: [0, 10, 50, 100], default: 0 },
    eloRange: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 9999 },
    },
    status: {
      type: String,
      enum: ['upcoming', 'in-progress', 'completed', 'cancelled'],
      default: 'upcoming',
    },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    currentRound: { type: Number, default: 0 },
    // bracket[i] = { round: Number, matches: [matchId, ...] }
    bracket: [
      {
        round: Number,
        matches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Match' }],
      },
    ],
    // standings[i] = { userId, points, wins, losses }
    standings: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        points: { type: Number, default: 0 },
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },
      },
    ],
    trophy: {
      title: { type: String, default: '' },
      imageUrl: { type: String, default: '' },
    },
    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Bonus points awarded to the winner
    prizePoints: { type: Number, default: 500 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Tournament', tournamentSchema);
