import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { matchApi } from '../api/matchApi';
import { tournamentApi } from '../api/tournamentApi';
import { userApi } from '../api/userApi';
import { useAppearance } from '../context/AppearanceContext';
import styles from './HomePage.module.scss';

const HomePage = () => {
  const [recentMatches, setRecentMatches] = useState([]);
  const [upcomingTournaments, setUpcomingTournaments] = useState([]);
  const [activity, setActivity] = useState(null);
  const { appearance } = useAppearance();

  useEffect(() => {
    matchApi.getRecent(appearance.lobbySize).then(setRecentMatches).catch(() => {});
    tournamentApi.getUpcoming().then(setUpcomingTournaments).catch(() => {});
    userApi.getActivity().then(setActivity).catch(() => {});
  }, [appearance.lobbySize]);

  return (
    <div className={styles.page}>
      {/* Hero */}
      <section className={styles.hero}>
        <h1>Spanish Poker Dice Platform</h1>
        <p>Bluff, bet, and roll your way to the top. Play tournaments, build your Elo, win trophies.</p>
        <div className={styles.heroBtns}>
          <Link to="/lobby" className="btn primary">Join a Game</Link>
          <Link to="/tournaments" className="btn ghost">View Tournaments</Link>
        </div>
      </section>

      {/* Activity stats */}
      {activity && (
        <section className={styles.section}>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statNum}>{activity.activeGames}</span>
              <span className={styles.statLabel}>Active games</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statNum}>{activity.activePlayers}</span>
              <span className={styles.statLabel}>Active players this week</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statNum}>{activity.gamesThisWeek}</span>
              <span className={styles.statLabel}>Games played this week</span>
            </div>
          </div>
        </section>
      )}

      {/* Game lobby preview */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2>Live Games</h2>
          <Link to="/lobby">View all →</Link>
        </div>
        {recentMatches.length === 0
          ? <p className="empty">No active games right now.</p>
          : (
            <div className="grid-2">
              {recentMatches.map((m) => (
                <Link to={`/game/${m._id}`} key={m._id} className={styles.matchCard}>
                  <div className={styles.matchBadge}>
                    <span className={`badge ${m.status}`}>{m.status}</span>
                    <span>{m.variant?.rounds}R · {m.variant?.timeControl}s · {m.variant?.straightsAllowed ? 'Straights' : 'No straights'}</span>
                  </div>
                  <div className={styles.matchPlayers}>
                    {m.players.map((p, i) => (
                      <span key={i}>{p.userId?.username || 'Waiting...'}</span>
                    ))}
                    {m.players.length < m.maxPlayers && <span className={styles.openSlot}>+{m.maxPlayers - m.players.length} open</span>}
                  </div>
                  <div className={styles.matchBuyIn}>Buy-in: {m.buyIn} pts</div>
                </Link>
              ))}
            </div>
          )}
      </section>

      {/* Upcoming tournaments */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2>Upcoming Tournaments</h2>
          <Link to="/tournaments">View all →</Link>
        </div>
        {upcomingTournaments.length === 0
          ? <p className="empty">No upcoming tournaments.</p>
          : (
            <div className={styles.tournamentList}>
              {upcomingTournaments.map((t) => (
                <Link to={`/tournaments/${t._id}`} key={t._id} className={styles.tournamentRow}>
                  <div className={styles.tInfo}>
                    <strong>{t.title}</strong>
                    <span className={styles.tMeta}>
                      {new Date(t.startDate).toLocaleDateString()} · {t.variant?.rounds}R · {t.variant?.straightsAllowed ? 'Straights' : 'No straights'}
                    </span>
                  </div>
                  <div className={styles.tPlayers}>
                    {t.participants?.length || 0} / {t.maxPlayers} players
                  </div>
                  <span className={`badge ${t.status}`}>{t.status}</span>
                </Link>
              ))}
            </div>
          )}
      </section>
    </div>
  );
};

export default HomePage;
