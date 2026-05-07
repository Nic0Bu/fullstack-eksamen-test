import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tournamentApi } from '../api/tournamentApi';
import styles from './TournamentListPage.module.scss';

const TournamentListPage = () => {
  const [upcoming, setUpcoming] = useState([]);
  const [past, setPast] = useState([]);
  const [upcomingTotal, setUpcomingTotal] = useState(0);
  const [upcomingPage, setUpcomingPage] = useState(1);
  const [pastPage, setPastPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('startDate');
  const [sortDir, setSortDir] = useState('asc');
  const [loading, setLoading] = useState(true);

  const LIMIT = 5;

  const loadUpcoming = async () => {
    const params = { page: upcomingPage, limit: LIMIT, sortBy, sortDir, status: 'upcoming,in-progress' };
    if (search.length >= 3) params.search = search;
    const data = await tournamentApi.getAll(params);
    setUpcoming(data.tournaments);
    setUpcomingTotal(data.total);
  };

  const loadPast = async () => {
    const data = await tournamentApi.getAll({ page: pastPage, limit: LIMIT, sortBy, sortDir, status: 'completed' });
    setPast(data.tournaments);
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([loadUpcoming(), loadPast()]).finally(() => setLoading(false));
  }, [upcomingPage, pastPage, search, sortBy, sortDir]);

  const upcomingPages = Math.ceil(upcomingTotal / LIMIT);

  const TournamentCard = ({ t }) => (
    <Link to={`/tournaments/${t._id}`} className={styles.card}>
      <div className={styles.cardTop}>
        <div>
          <h3>{t.title}</h3>
          <p className={styles.desc}>{t.description}</p>
        </div>
        <span className={`badge ${t.status}`}>{t.status}</span>
      </div>
      <div className={styles.cardMeta}>
        <span>📅 {new Date(t.startDate).toLocaleDateString()}</span>
        <span>🎲 {t.variant?.rounds}R · {t.variant?.timeControl}s</span>
        <span>👥 {t.participants?.length || 0}/{t.maxPlayers}</span>
        <span>💰 Buy-in: {t.buyIn} pts</span>
        {t.trophy?.title && <span>🏆 {t.trophy.title}</span>}
        {t.winner?.username && <span>🥇 Winner: {t.winner.username}</span>}
      </div>
      <div className={styles.cardAuthor}>by {t.createdBy?.username || 'Admin'}</div>
    </Link>
  );

  return (
    <div className="page">
      <h1 style={{ marginBottom: 20 }}>Tournaments</h1>

      {/* Search & Sort */}
      <div className={styles.controls}>
        <input className="input" placeholder="Search by title..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 280 }} />
        <select className="input" value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ width: 'auto' }}>
          <option value="startDate">Sort by date</option>
          <option value="title">Sort by title</option>
          <option value="players">Sort by players</option>
        </select>
        <select className="input" value={sortDir} onChange={(e) => setSortDir(e.target.value)} style={{ width: 'auto' }}>
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </div>

      {loading ? <div className="loading">Loading...</div> : (
        <>
          {/* Upcoming / ongoing */}
          <section className={styles.section}>
            <h2>Upcoming &amp; Ongoing</h2>
            {upcoming.length === 0 ? <div className="empty">No upcoming tournaments.</div> : (
              <>
                <div className={styles.list}>{upcoming.map((t) => <TournamentCard key={t._id} t={t} />)}</div>
                {upcomingPages > 1 && (
                  <div className="pagination">
                    <button onClick={() => setUpcomingPage(p => p - 1)} disabled={upcomingPage === 1}>← Prev</button>
                    <button onClick={() => setUpcomingPage(p => p + 1)} disabled={upcomingPage === upcomingPages}>Load more</button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Past tournaments */}
          <section className={styles.section}>
            <h2>Past Tournaments</h2>
            {past.length === 0 ? <div className="empty">No past tournaments.</div> : (
              <>
                <div className={styles.list}>{past.map((t) => <TournamentCard key={t._id} t={t} />)}</div>
                <button className="btn ghost" onClick={() => setPastPage(p => p + 1)} style={{ marginTop: 12 }}>Load more</button>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default TournamentListPage;
