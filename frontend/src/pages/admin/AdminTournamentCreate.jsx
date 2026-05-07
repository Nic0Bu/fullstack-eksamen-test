import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { tournamentApi } from '../../api/tournamentApi';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from './AdminLayout';
import styles from './AdminTournamentCreate.module.scss';

const AdminTournamentCreate = () => {
  const { id } = useParams(); // if id present, we're editing
  const { accessToken } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    startDate: '',
    tournamentRounds: 3,
    maxPlayers: 8,
    buyIn: 0,
    prizePoints: 500,
    variant: { straightsAllowed: true, rounds: 3, timeControl: 30 },
    eloRange: { min: 0, max: 9999 },
    trophy: { title: '', imageUrl: '' },
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      tournamentApi.getById(id).then((t) => {
        setForm({
          title: t.title,
          description: t.description,
          startDate: new Date(t.startDate).toISOString().slice(0, 16),
          tournamentRounds: t.tournamentRounds,
          maxPlayers: t.maxPlayers,
          buyIn: t.buyIn,
          prizePoints: t.prizePoints,
          variant: t.variant,
          eloRange: t.eloRange,
          trophy: t.trophy,
        });
      });
    }
  }, [id]);

  const set = (path, value) => {
    const keys = path.split('.');
    setForm((f) => {
      const updated = { ...f };
      if (keys.length === 1) updated[keys[0]] = value;
      else updated[keys[0]] = { ...updated[keys[0]], [keys[1]]: value };
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = { ...form, startDate: new Date(form.startDate).toISOString() };
      let result;
      if (id) {
        result = await tournamentApi.edit(accessToken, id, payload);
      } else {
        result = await tournamentApi.create(accessToken, payload);
      }
      navigate(`/tournaments/${result._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <h1 style={{ marginBottom: 24 }}>{id ? 'Edit Tournament' : 'Create Tournament'}</h1>
      {error && <div className="error-msg" style={{ marginBottom: 16 }}>{error}</div>}

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className="card">
          <h2>Basic Info</h2>
          <div className={styles.grid}>
            <div className="form-group">
              <label>Title *</label>
              <input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Start Date *</label>
              <input className="input" type="datetime-local" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} required />
            </div>
          </div>
          <div className="form-group" style={{ marginTop: 12 }}>
            <label>Description *</label>
            <textarea className="input" value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} maxLength={500} required />
          </div>
        </div>

        <div className="card">
          <h2>Structure</h2>
          <div className={styles.grid}>
            <div className="form-group">
              <label>Tournament Rounds</label>
              <input className="input" type="number" value={form.tournamentRounds} onChange={(e) => set('tournamentRounds', Number(e.target.value))} min={1} max={10} />
            </div>
            <div className="form-group">
              <label>Max Players</label>
              <input className="input" type="number" value={form.maxPlayers} onChange={(e) => set('maxPlayers', Number(e.target.value))} min={2} max={64} />
            </div>
            <div className="form-group">
              <label>Buy-in (pts)</label>
              <select className="input" value={form.buyIn} onChange={(e) => set('buyIn', Number(e.target.value))}>
                <option value={0}>Free</option>
                <option value={10}>10 pts</option>
                <option value={50}>50 pts</option>
                <option value={100}>100 pts</option>
              </select>
            </div>
            <div className="form-group">
              <label>Prize Points</label>
              <input className="input" type="number" value={form.prizePoints} onChange={(e) => set('prizePoints', Number(e.target.value))} min={0} />
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Game Variant</h2>
          <div className={styles.grid}>
            <div className="form-group">
              <label>In-game Rounds</label>
              <select className="input" value={form.variant.rounds} onChange={(e) => set('variant.rounds', Number(e.target.value))}>
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={7}>7</option>
              </select>
            </div>
            <div className="form-group">
              <label>Time Control</label>
              <select className="input" value={form.variant.timeControl} onChange={(e) => set('variant.timeControl', Number(e.target.value))}>
                <option value={10}>10s</option>
                <option value={30}>30s</option>
                <option value={90}>90s</option>
              </select>
            </div>
            <div className="form-group">
              <label>Straights</label>
              <select className="input" value={String(form.variant.straightsAllowed)} onChange={(e) => set('variant.straightsAllowed', e.target.value === 'true')}>
                <option value="true">Allowed</option>
                <option value="false">Not allowed</option>
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Trophy &amp; Elo</h2>
          <div className={styles.grid}>
            <div className="form-group">
              <label>Trophy Title</label>
              <input className="input" value={form.trophy.title} onChange={(e) => set('trophy.title', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Trophy Image URL</label>
              <input className="input" value={form.trophy.imageUrl} onChange={(e) => set('trophy.imageUrl', e.target.value)} placeholder="https://..." />
            </div>
            <div className="form-group">
              <label>Min Elo</label>
              <input className="input" type="number" value={form.eloRange.min} onChange={(e) => set('eloRange.min', Number(e.target.value))} min={0} />
            </div>
            <div className="form-group">
              <label>Max Elo</label>
              <input className="input" type="number" value={form.eloRange.max} onChange={(e) => set('eloRange.max', Number(e.target.value))} min={0} />
            </div>
          </div>
        </div>

        <button className="btn primary" type="submit" disabled={loading} style={{ alignSelf: 'flex-start', padding: '12px 32px' }}>
          {loading ? 'Saving...' : id ? 'Save Changes' : 'Create Tournament'}
        </button>
      </form>
    </AdminLayout>
  );
};

export default AdminTournamentCreate;
