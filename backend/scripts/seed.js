require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const Match = require('../src/models/Match');
const Tournament = require('../src/models/Tournament');
const Comment = require('../src/models/Comment');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  await Promise.all([User.deleteMany(), Match.deleteMany(), Tournament.deleteMany(), Comment.deleteMany()]);
  console.log('Cleared existing data');

  // Create users
  const hashedPw = await bcrypt.hash('Password123', 12);

  const users = await User.insertMany([
    {
      username: 'admin_user',
      email: 'admin@pokerdiice.com',
      password: hashedPw,
      age: 30,
      role: 'admin',
      isEmailVerified: true,
      points: 2000,
      bio: 'Platform administrator.',
      eloRating: { tc10: 1200, tc30: 1150, tc90: 1100 },
    },
    {
      username: 'Nic0Bu',
      email: 'nic@pokerdice.com',
      password: hashedPw,
      age: 22,
      isEmailVerified: true,
      points: 850,
      bio: 'Loves bluffing with a straight.',
      eloRating: { tc10: 1050, tc30: 1100, tc90: 980 },
    },
    {
      username: 'Posepilt',
      email: 'pose@pokerdice.com',
      password: hashedPw,
      age: 23,
      isEmailVerified: true,
      points: 1200,
      bio: 'Tournament specialist.',
      eloRating: { tc10: 1300, tc30: 1250, tc90: 1200 },
    },
    {
      username: 'emilllarsen',
      email: 'emil@pokerdice.com',
      password: hashedPw,
      age: 21,
      isEmailVerified: true,
      points: 600,
      bio: 'Fast games only.',
      eloRating: { tc10: 950, tc30: 900, tc90: 870 },
    },
    {
      username: 'DiceKing99',
      email: 'diceking@pokerdice.com',
      password: hashedPw,
      age: 28,
      isEmailVerified: true,
      points: 3000,
      bio: 'Five of a kind every time.',
      eloRating: { tc10: 1500, tc30: 1480, tc90: 1450 },
    },
    {
      username: 'QuickRoller',
      email: 'quick@pokerdice.com',
      password: hashedPw,
      age: 19,
      isEmailVerified: true,
      points: 400,
      bio: 'Speed is my game.',
      eloRating: { tc10: 1100, tc30: 900, tc90: 800 },
    },
  ]);

  console.log(`Created ${users.length} users`);

  const [admin, nic, pose, emil, diceKing, quickRoller] = users;

  // Create completed matches
  const matches = await Match.insertMany([
    {
      players: [
        { userId: nic._id, pointsAtStart: 900, isAnonymous: false },
        { userId: pose._id, pointsAtStart: 1250, isAnonymous: false },
      ],
      maxPlayers: 2,
      variant: { rounds: 3, straightsAllowed: true, timeControl: 30 },
      buyIn: 10,
      status: 'completed',
      startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      endedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      outcome: { winner: pose._id, isDraw: false, finalStacks: { [String(nic._id)]: 0, [String(pose._id)]: 20 } },
    },
    {
      players: [
        { userId: emil._id, pointsAtStart: 650, isAnonymous: false },
        { userId: diceKing._id, pointsAtStart: 3050, isAnonymous: false },
      ],
      maxPlayers: 2,
      variant: { rounds: 5, straightsAllowed: false, timeControl: 10 },
      buyIn: 50,
      status: 'completed',
      startedAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
      endedAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
      outcome: { winner: diceKing._id, isDraw: false, finalStacks: { [String(emil._id)]: 0, [String(diceKing._id)]: 100 } },
    },
    {
      players: [
        { userId: nic._id, pointsAtStart: 840, isAnonymous: false },
        { userId: diceKing._id, pointsAtStart: 2950, isAnonymous: false },
        { userId: quickRoller._id, pointsAtStart: 400, isAnonymous: false },
      ],
      maxPlayers: 3,
      variant: { rounds: 3, straightsAllowed: true, timeControl: 90 },
      buyIn: 10,
      status: 'completed',
      startedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      endedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000),
      outcome: { winner: nic._id, isDraw: false },
    },
    // Active games for the lobby
    {
      players: [{ userId: pose._id, pointsAtStart: 1200, isAnonymous: false }],
      maxPlayers: 2,
      variant: { rounds: 3, straightsAllowed: true, timeControl: 30 },
      buyIn: 10,
      status: 'waiting',
    },
    {
      players: [{ userId: diceKing._id, pointsAtStart: 3000, isAnonymous: false }],
      maxPlayers: 5,
      variant: { rounds: 5, straightsAllowed: false, timeControl: 10 },
      buyIn: 50,
      status: 'waiting',
      eloRange: { min: 1000, max: 9999 },
    },
    {
      players: [
        { userId: nic._id, pointsAtStart: 850, isAnonymous: false },
        { userId: emil._id, pointsAtStart: 600, isAnonymous: false },
      ],
      maxPlayers: 3,
      variant: { rounds: 7, straightsAllowed: true, timeControl: 90 },
      buyIn: 1,
      status: 'waiting',
    },
  ]);

  console.log(`Created ${matches.length} matches`);

  // Create tournaments
  const now = new Date();
  const tournaments = await Tournament.insertMany([
    {
      title: 'Spring Championship 2026',
      description: 'The biggest tournament of the season! Top 32 players compete in a 5-round round-robin to crown the Spring Champion.',
      createdBy: admin._id,
      startDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      variant: { straightsAllowed: true, rounds: 5, timeControl: 30 },
      tournamentRounds: 5,
      maxPlayers: 16,
      buyIn: 100,
      eloRange: { min: 900, max: 9999 },
      status: 'upcoming',
      participants: [nic._id, pose._id, diceKing._id, quickRoller._id],
      standings: [
        { userId: nic._id, points: 0, wins: 0, losses: 0 },
        { userId: pose._id, points: 0, wins: 0, losses: 0 },
        { userId: diceKing._id, points: 0, wins: 0, losses: 0 },
        { userId: quickRoller._id, points: 0, wins: 0, losses: 0 },
      ],
      trophy: { title: 'Spring Crown', imageUrl: '' },
      prizePoints: 1000,
    },
    {
      title: 'Blitz Masters',
      description: 'Fast-paced 10-second time control tournament. No straights allowed. Pure poker skill.',
      createdBy: admin._id,
      startDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      variant: { straightsAllowed: false, rounds: 3, timeControl: 10 },
      tournamentRounds: 3,
      maxPlayers: 8,
      buyIn: 50,
      status: 'upcoming',
      participants: [diceKing._id, quickRoller._id],
      standings: [
        { userId: diceKing._id, points: 0, wins: 0, losses: 0 },
        { userId: quickRoller._id, points: 0, wins: 0, losses: 0 },
      ],
      trophy: { title: 'Lightning Dice', imageUrl: '' },
      prizePoints: 500,
    },
    {
      title: 'Weekend Classic',
      description: 'A relaxed weekend tournament for all skill levels. Straights allowed, 90 second time control.',
      createdBy: admin._id,
      startDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      variant: { straightsAllowed: true, rounds: 7, timeControl: 90 },
      tournamentRounds: 4,
      maxPlayers: 32,
      buyIn: 10,
      status: 'upcoming',
      participants: [nic._id, emil._id],
      standings: [
        { userId: nic._id, points: 0, wins: 0, losses: 0 },
        { userId: emil._id, points: 0, wins: 0, losses: 0 },
      ],
      trophy: { title: 'Weekend Trophy', imageUrl: '' },
      prizePoints: 200,
    },
    {
      title: 'February Cup',
      description: 'Past tournament — well-fought battle ending in a close final.',
      createdBy: admin._id,
      startDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
      variant: { straightsAllowed: true, rounds: 5, timeControl: 30 },
      tournamentRounds: 3,
      maxPlayers: 8,
      buyIn: 50,
      status: 'completed',
      participants: [nic._id, pose._id, diceKing._id, emil._id],
      standings: [
        { userId: pose._id, points: 9, wins: 3, losses: 0 },
        { userId: diceKing._id, points: 6, wins: 2, losses: 1 },
        { userId: nic._id, points: 3, wins: 1, losses: 2 },
        { userId: emil._id, points: 0, wins: 0, losses: 3 },
      ],
      winner: pose._id,
      trophy: { title: 'February Cup Trophy', imageUrl: '' },
      prizePoints: 500,
    },
  ]);

  console.log(`Created ${tournaments.length} tournaments`);

  // Create comments
  const [completedMatch1, completedMatch2] = matches;
  await Comment.insertMany([
    { authorId: nic._id, text: 'Good game! That last round was intense.', targetType: 'Match', targetId: completedMatch1._id },
    { authorId: pose._id, text: 'Thanks! Your bluff on round 2 almost had me.', targetType: 'Match', targetId: completedMatch1._id },
    { authorId: admin._id, text: 'Great match to watch!', targetType: 'Match', targetId: completedMatch1._id },
    { authorId: diceKing._id, text: 'Solid game by both players.', targetType: 'Match', targetId: completedMatch2._id },
    { authorId: pose._id, text: 'Looking forward to Spring Championship!', targetType: 'Tournament', targetId: tournaments[0]._id },
    { authorId: nic._id, text: 'May the best dice win!', targetType: 'Tournament', targetId: tournaments[0]._id },
    { authorId: quickRoller._id, text: 'Finally a blitz tournament!', targetType: 'Tournament', targetId: tournaments[1]._id },
  ]);

  console.log('Created comments');
  console.log('\n=== Seed complete ===');
  console.log('Login with any of these accounts (password: Password123):');
  console.log('  admin@pokerdiice.com (admin)');
  console.log('  nic@pokerdice.com');
  console.log('  pose@pokerdice.com');
  console.log('  emil@pokerdice.com');
  console.log('  diceking@pokerdice.com');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
