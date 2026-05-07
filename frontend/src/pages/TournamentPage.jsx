import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { tournamentApi } from '../api/tournamentApi';
import { commentApi } from '../api/commentApi';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import styles from './TournamentPage.module.scss';

const TournamentPage = () => {
  const { id } = useParams();
  const { user, accessToken } = useAuth();
  const { send, on } = useSocket();
  const navigate = useNavigate();

  const [tournament, setTournament] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(null); // countdown to start

  const load = useCallback(async () => {
    const [t, c] = await Promise.all([tournamentApi.getById(id), commentApi.getComments('Tournament', id)]);
    setTournament(t);
    setComments(c);
  }, [id]);

  useEffect(() => { load().finally(() => setLoading(false)); }, [load]);

  // Join comment room for real-time comments
  useEffect(() => {
    send({ type: 'join_comment_room', targetType: 'Tournament', targetId: id });
    const unsub = on('new_comment', (msg) => setComments((prev) => [msg.comment, ...prev]));
    return unsub;
  }, [id, send, on]);

  // Countdown to start
  useEffect(() => {
    if (!tournament?.startDate || tournament.status !== 'upcoming') return;
    const update = () => {
      const diff = Math.max(0, Math.floor((new Date(tournament.startDate) - Date.now()) / 1000));
      setTimeLeft(diff);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [tournament]);

  const formatCountdown = (sec) => {
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (d > 0) return `${d}d ${h}h`;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m ${s}s`;
  };

  const isParticipant = tournament?.participants?.some((p) => String(p._id || p) === user?._id);
  const isAdmin = user?.role === 'admin';

  const handleJoin = async () => {
    if (!user) return navigate('/login');
    try { await tournamentApi.join(accessToken, id); await load(); } catch (err) { alert(err.message); }
  };

  const handleLeave = async () => {
    try { await tournamentApi.leave(accessToken, id); await load(); } catch (err) { alert(err.message); }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel this tournament?')) return;
    try { await tournamentApi.cancel(accessToken, id); await load(); } catch (err) { alert(err.message); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this tournament? This cannot be undone.')) return;
    try { await tournamentApi.delete(accessToken, id); navigate('/tournaments'); } catch (err) { alert(err.message); }
  };

  const handleStart = async () => {
    try { await tournamentApi.start(accessToken, id); await load(); } catch (err) { alert(err.message); }
  };

  const handleNextRound = async () => {
    try { await tournamentApi.nextRound(accessToken, id); await load(); } catch (err) { alert(err.message); }
  };

  const handleComment = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    send({ type: 'new_comment', targetType: 'Tournament', targetId: id, text: commentText });
    setCommentText('');
  };

  if (loading) return <div className="loading">Loading tournament...</div>;
  if (!tournament) return <div className="error-msg">Tournament not found.</div>;

  const t = tournament;

  return (
    <div className="page">
      <div className={styles.layout}>
        {/* Main content */}
        <div>
          <div className={styles.header}>
            <div>
              <h1>{t.title}</h1>
              <span className={`badge ${t.status}`}>{t.status}</span>
            </div>
            <div className={styles.actions}>
              {t.status === 'upcoming' && !isParticipant && user && (
                <button className="btn primary" onClick={handleJoin}>Join Tournament</button>
              )}
              {isParticipant && (
                <button className="btn ghost" onClick={handleLeave}>Leave</button>
              )}
              {isAdmin && (
                <>
                  <Link to={`/admin/tournaments/${t._id}/edit`} className="btn ghost">Edit</Link>
                  {t.status === 'upcoming' && <button className="btn primary" onClick={handleStart}>Start</button>}
                  {t.status === 'in-progress' && <button className="btn primary" onClick={handleNextRound}>Next Round</button>}
                  <button className="btn ghost" onClick={handleCancel}>Cancel</button>
                  <button className="btn danger" onClick={handleDelete}>Delete</button>
                </>
              )}
            </div>
          </div>

          <p className={styles.desc}>{t.description}</p>

          {/* Countdown */}
          {t.status === 'upcoming' && timeLeft !== null && (
            <div className={styles.countdown}>
              Starts in: <strong>{formatCountdown(timeLeft)}</strong>
            </div>
          )}

          <div className={styles.meta}>
            <div className="card">
              <h3>Tournament Rules</h3>
              <ul>
                <li>Rounds per match: {t.variant?.rounds}</li>
                <li>Time control: {t.variant?.timeControl}s total</li>
                <li>Straights: {t.variant?.straightsAllowed ? 'Allowed' : 'Not allowed'}</li>
                <li>Tournament rounds: {t.tournamentRounds}</li>
                <li>Buy-in: {t.buyIn} pts</li>
                <li>Elo range: {t.eloRange?.min} – {t.eloRange?.max}</li>
              </ul>
            </div>

            <div className="card">
              <h3>Trophy</h3>
              {t.trophy?.imageUrl && <img src={t.trophy.imageUrl} alt="Trophy" style={{ maxWidth: 120, marginBottom: 8 }} />}
              <p>{t.trophy?.title || 'No trophy set'}</p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Prize: {t.prizePoints} pts</p>
            </div>
          </div>

          {/* Participants */}
          <div className="card" style={{ marginTop: 20 }}>
            <h3>Players ({t.participants?.length || 0} / {t.maxPlayers})</h3>
            <div className={styles.playerList}>
              {(t.participants || []).map((p) => (
                <Link to={`/profile/${p._id || p}`} key={p._id || p} className={styles.playerChip}>
                  {p.profileImageUrl && <img src={p.profileImageUrl} alt="" />}
                  {p.username || 'Player'}
                </Link>
              ))}
            </div>
          </div>

          {/* Standings (for ongoing/completed) */}
          {(t.status === 'in-progress' || t.status === 'completed') && t.standings?.length > 0 && (
            <div className="card" style={{ marginTop: 20 }}>
              <h3>Standings {t.status === 'completed' && t.winner && `— Winner: ${t.winner.username || '?'}`}</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    <th style={{ padding: '8px 0' }}>#</th>
                    <th>Player</th>
                    <th>Points</th>
                    <th>W</th>
                    <th>L</th>
                  </tr>
                </thead>
                <tbody>
                  {[...t.standings].sort((a, b) => b.points - a.points).map((s, i) => (
                    <tr key={i} style={{ borderTop: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 0', color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td><Link to={`/profile/${s.userId?._id || s.userId}`}>{s.userId?.username || 'Player'}</Link></td>
                      <td style={{ fontWeight: 700 }}>{s.points}</td>
                      <td style={{ color: 'var(--success)' }}>{s.wins}</td>
                      <td style={{ color: 'var(--danger)' }}>{s.losses}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Ongoing games list (for spectators when tournament is in-progress) */}
          {t.status === 'in-progress' && !isParticipant && t.bracket?.length > 0 && (
            <div className="card" style={{ marginTop: 20 }}>
              <h3>Round {t.currentRound} Games</h3>
              {(t.bracket[t.bracket.length - 1]?.matches || []).map((m) => (
                <Link to={`/game/${m._id || m}`} key={m._id || m} className={styles.gameLink}>
                  View game →
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar: comments */}
        <aside className={styles.sidebar}>
          <h2>Comments</h2>
          {user && (
            <form onSubmit={handleComment} className={styles.commentForm}>
              <input className="input" placeholder="Write a comment..." value={commentText} onChange={(e) => setCommentText(e.target.value)} />
              <button className="btn primary" type="submit">Post</button>
            </form>
          )}
          <div className={styles.commentList}>
            {comments.map((c) => (
              <div key={c._id} className={styles.comment}>
                <strong>{c.authorId?.username}</strong>
                <p>{c.text}</p>
                <span>{new Date(c.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default TournamentPage;
