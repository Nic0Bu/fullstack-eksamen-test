// Core game logic for Spanish Poker Dice.
// Dice values: 1–6. Hand rankings (highest to lowest):
//   Five of a kind, Four of a kind, Full house,
//   Three of a kind, Two pair, One pair, High card
// Straights (1-2-3-4-5 or 2-3-4-5-6) are optionally counted as a special hand
// ranked between Full house and Three of a kind.

const rollDie = () => Math.floor(Math.random() * 6) + 1;

const rollDice = (count = 5) => Array.from({ length: count }, rollDie);

// Re-roll dice that are not held.
// currentDice: [1,4,3,6,2], held: [true, false, false, true, false]
// Returns new dice array with held positions unchanged.
const rerollDice = (currentDice, held) => {
  return currentDice.map((die, i) => (held[i] ? die : rollDie()));
};

// Count occurrences of each face value
const getCounts = (dice) => {
  const counts = {};
  for (const d of dice) counts[d] = (counts[d] || 0) + 1;
  return counts;
};

// Returns a numeric rank for a hand (higher = better)
// and a tiebreaker array for comparing equal-ranked hands
const evaluateHand = (dice, straightsAllowed = true) => {
  const sorted = [...dice].sort((a, b) => b - a);
  const counts = getCounts(dice);
  const values = Object.values(counts).sort((a, b) => b - a);

  const isStraight =
    straightsAllowed &&
    (JSON.stringify(sorted) === JSON.stringify([6, 5, 4, 3, 2]) ||
      JSON.stringify(sorted) === JSON.stringify([5, 4, 3, 2, 1]));

  let rank;
  if (values[0] === 5) rank = 7;           // Five of a kind
  else if (values[0] === 4) rank = 6;      // Four of a kind
  else if (values[0] === 3 && values[1] === 2) rank = 5; // Full house
  else if (isStraight) rank = 4;           // Straight (optional)
  else if (values[0] === 3) rank = 3;      // Three of a kind
  else if (values[0] === 2 && values[1] === 2) rank = 2; // Two pair
  else if (values[0] === 2) rank = 1;      // One pair
  else rank = 0;                           // High card

  return { rank, tiebreaker: sorted };
};

// Compare two hands. Returns 1 if handA wins, -1 if handB wins, 0 for draw.
const compareHands = (diceA, diceB, straightsAllowed = true) => {
  const a = evaluateHand(diceA, straightsAllowed);
  const b = evaluateHand(diceB, straightsAllowed);

  if (a.rank !== b.rank) return a.rank > b.rank ? 1 : -1;

  for (let i = 0; i < a.tiebreaker.length; i++) {
    if (a.tiebreaker[i] !== b.tiebreaker[i]) {
      return a.tiebreaker[i] > b.tiebreaker[i] ? 1 : -1;
    }
  }
  return 0; // draw
};

// Determine winner(s) among multiple players.
// players: [{ userId, dice }]
// Returns: [{ userId, rank, isWinner }]
const determineWinners = (players, straightsAllowed = true) => {
  const evaluated = players.map((p) => ({
    ...p,
    ...evaluateHand(p.dice, straightsAllowed),
  }));

  const maxRank = Math.max(...evaluated.map((p) => p.rank));
  const topPlayers = evaluated.filter((p) => p.rank === maxRank);

  // Among players with same rank, find highest tiebreaker
  let winners = topPlayers;
  for (let i = 0; i < topPlayers[0].tiebreaker.length; i++) {
    const maxVal = Math.max(...winners.map((p) => p.tiebreaker[i]));
    winners = winners.filter((p) => p.tiebreaker[i] === maxVal);
    if (winners.length === 1) break;
  }

  const winnerIds = new Set(winners.map((w) => String(w.userId)));

  return evaluated.map((p) => ({
    userId: p.userId,
    rank: p.rank,
    isWinner: winnerIds.has(String(p.userId)),
  }));
};

// Weekly points: grant 100 points if a week has passed since last grant
const grantWeeklyPoints = async (user) => {
  const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  if (!user.lastPointsGranted || now - new Date(user.lastPointsGranted).getTime() >= ONE_WEEK) {
    user.points += 100;
    user.lastPointsGranted = new Date();
    await user.save();
  }
  return user;
};

module.exports = {
  rollDice,
  rerollDice,
  evaluateHand,
  compareHands,
  determineWinners,
  grantWeeklyPoints,
};
