import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { matchApi } from '../api/matchApi';
import { useAuth } from '../context/AuthContext';
import styles from './LobbyPage.module.scss';

const LobbyPage = () => {
  const { user, accessToken } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ maxPlayers: 2, rounds: 3, straightsAllowed: true, timeControl: 30, buyIn: 1, eloMin: 0, eloMax: 9999 });
  const [filters, setFilters] = useState({ rounds: '', straightsAllowed: '', timeControl: '' });

  const LIMIT = 10;

  const load = async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT, status: 'waiting' };
      if (filters.rounds) params.rounds = filters.rounds;
      if (filters.timeControl) params.timeControl = filters.timeControl;
      if (filters.straightsAllowed !== '') params.straightsAllowed = filters.straightsAllowed;
      const data = await matchApi.getAll(params);
      setMatches(data.matches);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, filters]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setFilter = (key) => (e) => { setFilters((f) => ({ ...f, [key]: e.target.value })); setPage(1); };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    setCreating(true);
    try {
      const match = await matchApi.create(accessToken, {
        maxPlayers: Number(form.maxPlayers),
        variant: { rounds: Number(form.rounds), straightsAllowed: form.straightsAllowed === 'true' || form.straightsAllowed === true, timeControl: Number(form.timeControl) },
        buyIn: Number(form.buyIn),
        eloRange: { min: Number(form.eloMin), max: Number(form.eloMax) },
      });
      navigate(`/game/${match._id}`);
    } catch (err) {
      alert(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (matchId) => {
    if (!user) return navigate('/login');
    try {
      await matchApi.join(accessToken, matchId);
      navigate(`/game/${matchId}`);
    } catch (err) {
      alert(err.message);
    }
  };

  const pages = Math.ceil(total / LIMIT);

  return (
    <div className="page">
      <div className={styles.topBar}>
        <h1>Game Lobby</h1>
        <button className="btn primary" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? 'Cancel' : '+ Create Game'}
        </button>
      </div>

      {/* Create game form */}
      {showCreate && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ marginBottom: 16 }}>Create a new game</h2>
          <form onSubmit={handleCreate} className={styles.createForm}>
            <div className="form-group">
              <label>Max players</label>
              <select className="input" value={form.maxPlayers} onChange={set('maxPlayers')}>
                <option value={2}>2 players</option>
                <option value={3}>3 players</option>
                <option value={5}>5 players</option>
              </select>
            </div>
            <div className="form-group">
              <label>Rounds</label>
              <select className="input" value={form.rounds} onChange={set('rounds')}>
                <option value={3}>3 rounds</option>
                <option value={5}>5 rounds</option>
                <option value={7}>7 rounds</option>
              </select>
            </div>
            <div className="form-group">
              <label>Straights</label>
              <select className="input" value={String(form.straightsAllowed)} onChange={set('straightsAllowed')}>
                <option value="true">Allowed</option>
                <option value="false">Not allowed</option>
              </select>
            </div>
            <div className="form-group">
              <label>Time control (total sec)</label>
              <select className="input" value={form.timeControl} onChange={set('timeControl')}>
                <option value={10}>10s</option>
                <option value={30}>30s</option>
                <option value={90}>90s</option>
              </select>
            </div>
            <div className="form-group">
              <label>Buy-in (points)</label>
              <select className="input" value={form.buyIn} onChange={set('buyIn')}>
                <option value={1}>1 pt</option>
                <option value={10}>10 pts</option>
                <option value={50}>50 pts</option>
              </select>
            </div>
            <div className="form-group">
              <label>Elo range (min)</label>
              <input className="input" type="number" value={form.eloMin} onChange={set('eloMin')} min={0} />
            </div>
            <div className="form-group">
              <label>Elo range (max)</label>
              <input className="input" type="number" value={form.eloMax} onChange={set('eloMax')} min={0} />
            </div>
            <button className="btn primary" type="submit" disabled={creating}>{creating ? 'Creating...' : 'Create game'}</button>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className={styles.filters}>
        <select className="input" value={filters.rounds} onChange={setFilter('rounds')}>
          <option value="">All rounds</option>
          <option value={3}>3 rounds</option>
          <option value={5}>5 rounds</option>
          <option value={7}>7 rounds</option>
        </select>
        <select className="input" value={filters.timeControl} onChange={setFilter('timeControl')}>
          <option value="">All time controls</option>
          <option value={10}>10s</option>
          <option value={30}>30s</option>
          <option value={90}>90s</option>
        </select>
        <select className="input" value={filters.straightsAllowed} onChange={setFilter('straightsAllowed')}>
          <option value="">Straights: any</option>
          <option value="true">Straights allowed</option>
          <option value="false">No straights</option>
        </select>
      </div>

      {/* Match list */}
      {loading ? <div className="loading">Loading games...</div> : (
        <>
          {matches.length === 0 ? <div className="empty">No open games matching your filters.</div> : (
            <div className={styles.matchList}>
              {matches.map((m) => (
                <div key={m._id} className={styles.matchRow}>
                  <div className={styles.matchInfo}>
                    <span className={`badge ${m.status}`}>{m.status}</span>
                    <span>{m.variant?.rounds}R · {m.variant?.timeControl}s · {m.variant?.straightsAllowed ? 'Straights' : 'No straights'} · Buy-in: {m.buyIn}pts</span>
                    <span className={styles.players}>
                      {m.players.map((p) => p.userId?.username || 'Player').join(', ')}
                      {' '}({m.players.length}/{m.maxPlayers})
                    </span>
                  </div>
                  <div className={styles.matchActions}>
                    <Link to={`/game/${m._id}`} className="btn ghost">View</Link>
                    {m.players.length < m.maxPlayers && (
                      <button className="btn primary" onClick={() => handleJoin(m._id)}>Join</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {pages > 1 && (
            <div className="pagination">
              <button onClick={() => setPage(page - 1)} disabled={page === 1}>← Prev</button>
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                <button key={p} className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{p}</button>
              ))}
              <button onClick={() => setPage(page + 1)} disabled={page === pages}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default LobbyPage;
