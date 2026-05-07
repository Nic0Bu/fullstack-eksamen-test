const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const Match = require('../models/Match');
const Comment = require('../models/Comment');
const User = require('../models/User');
const { rollDice, rerollDice, determineWinners } = require('../services/gameService');
const { recalculateElo } = require('../services/eloService');

// rooms[matchId] = Set of WebSocket clients in that room
const rooms = new Map();

const send = (ws, data) => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
};

const broadcast = (matchId, data, excludeWs = null) => {
  const room = rooms.get(String(matchId));
  if (!room) return;
  room.forEach((client) => {
    if (client !== excludeWs) send(client, data);
  });
};

const broadcastAll = (matchId, data) => broadcast(matchId, data, null);

const setupWebSocket = (server) => {
  const wss = new WebSocket.Server({ server });

  wss.on('connection', (ws) => {
    ws.userId = null;
    ws.currentRoom = null;

    ws.on('message', async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        return send(ws, { type: 'error', message: 'Invalid JSON' });
      }

      try {
        await handleMessage(ws, msg);
      } catch (err) {
        console.error('WS error:', err.message);
        send(ws, { type: 'error', message: err.message });
      }
    });

    ws.on('close', () => {
      if (ws.currentRoom) {
        const room = rooms.get(ws.currentRoom);
        if (room) room.delete(ws);
      }
    });
  });

  return wss;
};

const handleMessage = async (ws, msg) => {
  switch (msg.type) {
    case 'authenticate':
      return handleAuth(ws, msg);
    case 'join_game':
      return handleJoinGame(ws, msg);
    case 'join_comment_room':
      return handleJoinCommentRoom(ws, msg);
    case 'hold_dice':
      return handleHoldDice(ws, msg);
    case 'bet_action':
      return handleBetAction(ws, msg);
    case 'new_comment':
      return handleNewComment(ws, msg);
    default:
      send(ws, { type: 'error', message: `Unknown message type: ${msg.type}` });
  }
};

// Authenticate the WebSocket connection using the access token
const handleAuth = (ws, msg) => {
  try {
    const decoded = jwt.verify(msg.token, process.env.JWT_ACCESS_SECRET);
    ws.userId = String(decoded.userId);
    send(ws, { type: 'authenticated', userId: ws.userId });
  } catch {
    send(ws, { type: 'error', message: 'Invalid token' });
  }
};

// Join a game room and receive current game state
const handleJoinGame = async (ws, msg) => {
  const { matchId } = msg;
  const roomKey = `game:${matchId}`;

  // Leave previous room
  if (ws.currentRoom) {
    const prev = rooms.get(ws.currentRoom);
    if (prev) prev.delete(ws);
  }

  if (!rooms.has(roomKey)) rooms.set(roomKey, new Set());
  rooms.get(roomKey).add(ws);
  ws.currentRoom = roomKey;

  const match = await Match.findById(matchId).populate('players.userId', 'username profileImageUrl');
  if (!match) return send(ws, { type: 'error', message: 'Match not found' });

  // Send state — but only the user's own dice
  const stateForUser = buildGameStateForUser(match, ws.userId);
  send(ws, { type: 'game_state', match: stateForUser });
};

// Join a comment room for a match or tournament (for real-time comments)
const handleJoinCommentRoom = (ws, msg) => {
  const { targetType, targetId } = msg;
  const roomKey = `comments:${targetType}:${targetId}`;

  if (ws.currentRoom) {
    const prev = rooms.get(ws.currentRoom);
    if (prev) prev.delete(ws);
  }

  if (!rooms.has(roomKey)) rooms.set(roomKey, new Set());
  rooms.get(roomKey).add(ws);
  ws.currentRoom = roomKey;

  send(ws, { type: 'joined_comment_room', roomKey });
};

// Player selects which dice to hold
const handleHoldDice = async (ws, msg) => {
  const { matchId, holds } = msg; // holds = [true, false, false, true, false]
  if (!ws.userId) return send(ws, { type: 'error', message: 'Not authenticated' });

  const match = await Match.findById(matchId);
  if (!match || match.status !== 'in-progress') return send(ws, { type: 'error', message: 'Game not active' });
  if (match.gameState.phase !== 'rolling') return send(ws, { type: 'error', message: 'Not in rolling phase' });

  const playerInGame = match.players.some((p) => String(p.userId) === ws.userId);
  if (!playerInGame) return send(ws, { type: 'error', message: 'Not a player in this game' });

  // Update holds for this player
  match.gameState.holds[ws.userId] = holds;
  match.markModified('gameState');
  await match.save();

  // Tell everyone else how many dice this player held (not which ones — bluffing allowed)
  broadcast(`game:${matchId}`, {
    type: 'opponent_holds',
    userId: ws.userId,
    heldCount: holds.filter(Boolean).length,
  }, ws);

  // Send the player their newly rolled dice
  const newDice = rerollDice(match.gameState.rolls[ws.userId], holds);
  match.gameState.rolls[ws.userId] = newDice;
  match.markModified('gameState');
  await match.save();

  send(ws, { type: 'your_dice', dice: newDice });
};

// Player places a bet: action = 'bet' | 'match' | 'fold' | 'raise', amount = points
const handleBetAction = async (ws, msg) => {
  const { matchId, action, amount } = msg;
  if (!ws.userId) return send(ws, { type: 'error', message: 'Not authenticated' });

  const match = await Match.findById(matchId);
  if (!match || match.status !== 'in-progress') return send(ws, { type: 'error', message: 'Game not active' });

  const gs = match.gameState;

  // Record this player's bet action
  gs.bets[ws.userId] = { action, amount: Number(amount) || 0 };

  if (action === 'bet' || action === 'raise') {
    gs.highestBet = Math.max(gs.highestBet, Number(amount));
    gs.pot += Number(amount);
    gs.stacks[ws.userId] = (gs.stacks[ws.userId] || 0) - Number(amount);
  } else if (action === 'match') {
    const diff = gs.highestBet - (gs.bets[ws.userId]?.amount || 0);
    gs.pot += diff;
    gs.stacks[ws.userId] = (gs.stacks[ws.userId] || 0) - diff;
  }
  // fold: no points added

  match.markModified('gameState');
  await match.save();

  // Broadcast bet update to the room
  broadcastAll(`game:${matchId}`, {
    type: 'bet_update',
    userId: ws.userId,
    action,
    pot: gs.pot,
    highestBet: gs.highestBet,
  });

  // Check if all active players have acted
  const activePlayers = match.players.filter(
    (p) => p.userId && gs.bets[String(p.userId)]?.action !== 'fold'
  );
  const allActed = activePlayers.every((p) => gs.bets[String(p.userId)] !== null);
  const allMatchedOrFolded = match.players.every((p) => {
    if (!p.userId) return true;
    const bet = gs.bets[String(p.userId)];
    if (!bet) return false;
    return bet.action === 'fold' || bet.amount >= gs.highestBet;
  });

  if (allActed && allMatchedOrFolded) {
    await revealAndEndRound(match);
  }
};

const revealAndEndRound = async (match) => {
  const gs = match.gameState;
  const straightsAllowed = match.variant.straightsAllowed;

  // Reveal all dice
  const activePlayers = match.players
    .filter((p) => p.userId && gs.bets[String(p.userId)]?.action !== 'fold')
    .map((p) => ({ userId: String(p.userId), dice: gs.rolls[String(p.userId)] || [] }));

  const results = determineWinners(activePlayers, straightsAllowed);

  // Give pot to winner(s) — split on draw
  const winners = results.filter((r) => r.isWinner);
  const share = Math.floor(gs.pot / winners.length);
  winners.forEach((w) => {
    gs.stacks[w.userId] = (gs.stacks[w.userId] || 0) + share;
  });
  gs.pot = 0;
  gs.highestBet = 0;

  // Store round result
  gs.roundResults.push({ round: gs.currentRound, results, allDice: { ...gs.rolls } });

  broadcastAll(`game:${String(match._id)}`, {
    type: 'reveal',
    allDice: gs.rolls,
    results,
  });

  // Check if game is over
  if (gs.currentRound >= match.variant.rounds) {
    await endGame(match, gs, results);
  } else {
    // Next round
    gs.currentRound += 1;
    gs.phase = 'rolling';
    gs.bets = {};

    // Roll fresh dice for all players
    match.players.forEach((p) => {
      if (p.userId) {
        const uid = String(p.userId);
        gs.rolls[uid] = rollDice(5);
        gs.holds[uid] = [false, false, false, false, false];
      }
    });

    match.markModified('gameState');
    await match.save();

    broadcastAll(`game:${String(match._id)}`, { type: 'next_round', round: gs.currentRound });

    // Send each player their own new dice
    const room = rooms.get(`game:${String(match._id)}`);
    if (room) {
      room.forEach((client) => {
        if (client.userId && gs.rolls[client.userId]) {
          send(client, { type: 'your_dice', dice: gs.rolls[client.userId] });
        }
      });
    }
  }
};

const endGame = async (match, gs, lastRoundResults) => {
  match.status = 'completed';
  match.endedAt = new Date();

  // Determine overall winner by highest remaining stack
  const playerStacks = match.players
    .filter((p) => p.userId)
    .map((p) => ({ userId: String(p.userId), finalPoints: gs.stacks[String(p.userId)] || 0 }));

  const maxStack = Math.max(...playerStacks.map((p) => p.finalPoints));
  const gameWinners = playerStacks.filter((p) => p.finalPoints === maxStack);

  match.outcome.winner = gameWinners.length === 1 ? gameWinners[0].userId : null;
  match.outcome.isDraw = gameWinners.length > 1;
  match.outcome.finalStacks = gs.stacks;

  // Recalculate Elo
  const eloPlayers = await Promise.all(
    playerStacks.map(async (p) => {
      const user = await User.findById(p.userId).select('eloRating');
      const tc = `tc${match.variant.timeControl}`;
      return { userId: p.userId, currentElo: user?.eloRating?.[tc] || 1000, finalPoints: p.finalPoints };
    })
  );

  const eloResults = recalculateElo(eloPlayers);
  for (const result of eloResults) {
    const tc = `tc${match.variant.timeControl}`;
    await User.findByIdAndUpdate(result.userId, {
      $set: { [`eloRating.${tc}`]: result.newElo },
      $inc: { points: playerStacks.find((p) => p.userId === result.userId)?.finalPoints || 0 },
    });
  }

  match.markModified('gameState');
  await match.save();

  broadcastAll(`game:${String(match._id)}`, {
    type: 'game_end',
    outcome: match.outcome,
    eloChanges: eloResults,
    finalStacks: gs.stacks,
  });
};

// New comment via WebSocket — saves to DB and broadcasts to comment room
const handleNewComment = async (ws, msg) => {
  if (!ws.userId) return send(ws, { type: 'error', message: 'Not authenticated' });
  const { text, targetType, targetId } = msg;

  const comment = await Comment.create({ authorId: ws.userId, text, targetType, targetId });
  const populated = await comment.populate('authorId', 'username profileImageUrl');

  const roomKey = `comments:${targetType}:${targetId}`;
  broadcastAll(roomKey, { type: 'new_comment', comment: populated });
};

// Build game state safe to send to a specific user (hides others' dice)
const buildGameStateForUser = (match, userId) => {
  const obj = match.toObject ? match.toObject() : match;
  const gs = obj.gameState || {};

  const filteredRolls = {};
  if (gs.rolls) {
    Object.keys(gs.rolls).forEach((uid) => {
      if (uid === String(userId)) filteredRolls[uid] = gs.rolls[uid];
    });
  }

  return { ...obj, gameState: { ...gs, rolls: filteredRolls } };
};

module.exports = { setupWebSocket };
