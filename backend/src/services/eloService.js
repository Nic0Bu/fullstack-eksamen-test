// Elo calculation adapted for 2–5 players.
// For each pair (i, j): if player i ended with more points than player j,
// player i "won" the pairing, player j "lost". Draws split the result.
// We then average each player's net Elo change across all their pairings.

const K = 32; // standard K-factor

// expected score for player A against player B
const expectedScore = (ratingA, ratingB) => {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
};

/**
 * Recalculate Elo for all players in a finished game.
 * @param {Array} players - [{ userId, currentElo, finalPoints }]
 * @returns {Array} - [{ userId, newElo, delta }]
 */
const recalculateElo = (players) => {
  const n = players.length;
  const deltas = new Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const ea = expectedScore(players[i].currentElo, players[j].currentElo);
      const eb = 1 - ea;

      let sa, sb;
      if (players[i].finalPoints > players[j].finalPoints) {
        sa = 1; sb = 0;
      } else if (players[i].finalPoints < players[j].finalPoints) {
        sa = 0; sb = 1;
      } else {
        sa = 0.5; sb = 0.5;
      }

      deltas[i] += K * (sa - ea);
      deltas[j] += K * (sb - eb);
    }
  }

  // Average the delta over all pairings each player participated in
  return players.map((p, i) => {
    const pairings = n - 1;
    const avgDelta = Math.round(deltas[i] / pairings);
    return {
      userId: p.userId,
      newElo: Math.max(100, p.currentElo + avgDelta), // floor at 100
      delta: avgDelta,
    };
  });
};

module.exports = { recalculateElo };
