const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 20,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false, // never returned in queries unless explicitly asked
    },
    age: {
      type: Number,
      required: true,
      min: 18,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    // Elo rating split by time control (10/30/90 seconds total)
    eloRating: {
      tc10: { type: Number, default: 1000 },
      tc30: { type: Number, default: 1000 },
      tc90: { type: Number, default: 1000 },
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    // Email verification
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationCode: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    // Refresh tokens stored server-side so we can invalidate them
    refreshTokens: {
      type: [{ token: String, createdAt: { type: Date, default: Date.now } }],
      select: false,
    },
    // Points for buy-in (each week 100 points are added)
    points: {
      type: Number,
      default: 500, // start with 500 so new users can play immediately
    },
    lastPointsGranted: {
      type: Date,
      default: Date.now,
    },
    bio: {
      type: String,
      maxlength: 300,
      default: '',
    },
    profileImageUrl: {
      type: String,
      default: '',
    },
    trophies: [
      {
        title: String,
        imageUrl: String,
        wonAt: { type: Date, default: Date.now },
      },
    ],
    appearance: {
      theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
      boardColor: { type: String, default: '#1c2130' },
      sound: { type: Boolean, default: true },
      lobbySize: { type: Number, default: 5 },
    },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare plain password to hashed
userSchema.methods.comparePassword = async function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);
