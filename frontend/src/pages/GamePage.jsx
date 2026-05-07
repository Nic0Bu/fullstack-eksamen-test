import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { matchApi } from '../api/matchApi';
import { commentApi } from '../api/commentApi';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useAppearance } from '../context/AppearanceContext';
import styles from './GamePage.module.scss';

const GamePage = () => {
  const { id } = useParams();
  const { user, accessToken } = useAuth();
  const { send, on } = useSocket();
  const { appearance } = useAppearance();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [gameEnd, setGameEnd] = useState(null);
  const boardRef = useRef(null);

  // Load initial match state
  useEffect(() => {
    matchApi.getById(accessToken, id).then(setMatch).catch(console.error);
    commentApi.getComments('Match', id).then(setComments).catch(() => {});
  }, [id, accessToken]);

  // Join WebSocket rooms
  useEffect(() => {
    if (!match) return;
    send({ type: 'join_game', matchId: id });
    send({ type: 'join_comment_room', targetType: 'Match', targetId: id });
  }, [match, id, send]);

  // Subscribe to WebSocket events
  useEffect(() => {
    const unsubs = [
      on('game_state', (msg) => setMatch(msg.match)),
      on('your_dice', (msg) => {
        setMatch((prev) => {
          if (!prev) return prev;
          const gs = { ...prev.gameState, rolls: { ...prev.gameState?.rolls, [user?._id]: msg.dice } };
          return { ...prev, gameState: gs };
        });
        if (appearance.sound) playSound('roll');
      }),
      on('opponent_holds', () => { /* Opponents held dice — we just know count, not which */ }),
      on('bet_update', (msg) => {
        setMatch((prev) => {
          if (!prev) return prev;
          const gs = { ...prev.gameState, pot: msg.pot, highestBet: msg.highestBet };
          return { ...prev, gameState: gs };
        });
      }),
      on('reveal', (msg) => {
        setMatch((prev) => {
          if (!prev) return prev;
          const gs = { ...prev.gameState, rolls: msg.allDice, phase: 'reveal' };
          return { ...prev, gameState: gs };
        });
        if (appearance.sound) playSound('reveal');
      }),
      on('next_round', (msg) => {
        setMatch((prev) => {
          if (!prev) return prev;
          const gs = { ...prev.gameState, currentRound: msg.round, phase: 'rolling', bets: {} };
          return { ...prev, gameState: gs };
        });
        if (appearance.sound) playSound('roundStart');
      }),
      on('game_end', (msg) => {
        setGameEnd(msg);
        setMatch((prev) => prev ? { ...prev, status: 'completed', outcome: msg.outcome } : prev);
        if (appearance.sound) playSound('gameEnd');
      }),
      on('new_comment', (msg) => {
        setComments((prev) => [msg.comment, ...prev]);
      }),
    ];
    return () => unsubs.forEach((fn) => fn());
  }, [on, user, appearance.sound]);

  // Connect React board events to WebSocket
  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;

    const onHolds = (e) => {
      send({ type: 'hold_dice', matchId: id, holds: e.detail.holds });
    };
    const onBet = (e) => {
      send({ type: 'bet_action', matchId: id, action: e.detail.action, amount: e.detail.amount });
    };

    board.addEventListener('board-holds-changed', onHolds);
    board.addEventListener('board-bet-action', onBet);
    return () => {
      board.removeEventListener('board-holds-changed', onHolds);
      board.removeEventListener('board-bet-action', onBet);
    };
  }, [id, send]);

  // Update board attributes when match state changes
  useEffect(() => {
    const board = boardRef.current;
    if (!board || !match) return;
    board.setAttribute('game-state', JSON.stringify(match));
    board.setAttribute('user-id', user?._id || '');
    board.setAttribute('board-color', appearance.boardColor);
    board.setAttribute('sound-enabled', String(appearance.sound));
  }, [match, user, appearance]);

  const handleLeave = async () => {
    if (!window.confirm('Leave this game? Your buy-in will be refunded.')) return;
    try {
      await matchApi.leave(accessToken, id);
      navigate('/lobby');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    // Use WS if connected, fallback to REST
    send({ type: 'new_comment', targetType: 'Match', targetId: id, text: commentText });
    setCommentText('');
  };

  const playSound = (type) => {
    // Sounds are played via the Audio API — files should be in /public/sounds/
    const sounds = { roll: '/sounds/roll.mp3', reveal: '/sounds/reveal.mp3', roundStart: '/sounds/round-start.mp3', gameEnd: '/sounds/game-end.mp3' };
    if (sounds[type]) {
      const audio = new Audio(sounds[type]);
      audio.volume = 0.5;
      audio.play().catch(() => {}); // ignore if file doesn't exist
    }
  };

  if (!match) return <div className="loading">Loading game...</div>;

  return (
    <div className="page">
      <div className={styles.layout}>
        {/* Main board */}
        <div className={styles.main}>
          <div className={styles.header}>
            <div>
              <h1>Game</h1>
              <span className={`badge ${match.status}`}>{match.status}</span>
              {match.tournamentId && (
                <span style={{ marginLeft: 10, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Part of: <Link to={`/tournaments/${match.tournamentId._id || match.tournamentId}`}>{match.tournamentId.title || 'Tournament'}</Link>
                </span>
              )}
            </div>
            {match.status === 'waiting' && user && match.players.some(p => String(p.userId?._id || p.userId) === user._id) && (
              <button className="btn danger" onClick={handleLeave}>Leave</button>
            )}
          </div>

          <div className={styles.meta}>
            <span>{match.variant?.rounds} rounds</span>
            <span>{match.variant?.timeControl}s total</span>
            <span>{match.variant?.straightsAllowed ? 'Straights allowed' : 'No straights'}</span>
            <span>Buy-in: {match.buyIn} pts</span>
          </div>

          {/* Web Component game board */}
          <dice-poker-board ref={boardRef}></dice-poker-board>

          {/* Game end banner */}
          {gameEnd && (
            <div className={styles.gameEndBanner}>
              <h2>Game Over</h2>
              {gameEnd.outcome?.isDraw
                ? <p>It&apos;s a draw! Points split.</p>
                : <p>Winner: {match.players.find(p => String(p.userId?._id || p.userId) === String(gameEnd.outcome?.winner))?.userId?.username || 'Unknown'}</p>}
              {gameEnd.eloChanges?.map((ec) => (
                <div key={ec.userId} style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Elo change: {ec.delta > 0 ? '+' : ''}{ec.delta} → {ec.newElo}
                </div>
              ))}
              <Link to="/lobby" className="btn primary" style={{ marginTop: 16, display: 'inline-block' }}>Back to Lobby</Link>
            </div>
          )}
        </div>

        {/* Sidebar: comments */}
        <aside className={styles.sidebar}>
          <h2>Comments</h2>
          {user && (
            <form onSubmit={handleComment} className={styles.commentForm}>
              <input className="input" placeholder="Add a comment..." value={commentText} onChange={(e) => setCommentText(e.target.value)} />
              <button className="btn primary" type="submit">Post</button>
            </form>
          )}
          <div className={styles.commentList}>
            {comments.map((c) => (
              <div key={c._id} className={styles.comment}>
                <strong>{c.authorId?.username || 'User'}</strong>
                <p>{c.text}</p>
                <span>{new Date(c.createdAt).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default GamePage;
