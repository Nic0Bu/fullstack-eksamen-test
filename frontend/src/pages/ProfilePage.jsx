import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { userApi } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import styles from './ProfilePage.module.scss';

const ProfilePage = () => {
  const { id } = useParams();
  const { user, accessToken, updateUserLocally } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [recentMatches, setRecentMatches] = useState([]);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const fileRef = useRef();

  const isOwner = user?._id === id;

  const load = async (p = 1) => {
    const data = await userApi.getById(accessToken, id, { page: p, limit: 5 });
    setProfile(data.user);
    setStats(data.stats);
    setRecentMatches(p === 1 ? data.recentMatches : (prev) => [...prev, ...data.recentMatches]);
  };

  useEffect(() => { load().finally(() => setLoading(false)); }, [id]);

  const handleEdit = () => {
    setForm({ username: profile.username, bio: profile.bio || '', age: profile.age });
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await userApi.update(accessToken, id, form);
      updateUserLocally(form);
      setProfile((prev) => ({ ...prev, ...form }));
      setEditing(false);
      setMsg('Profile updated!');
    } catch (err) { setMsg(err.message); }
  };

  const handleAvatar = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const data = await userApi.uploadAvatar(accessToken, id, file);
    setProfile((prev) => ({ ...prev, profileImageUrl: data.profileImageUrl }));
    updateUserLocally({ profileImageUrl: data.profileImageUrl });
  };

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    userApi.getById(accessToken, id, { page: next, limit: 5 }).then((data) => {
      setRecentMatches((prev) => [...prev, ...data.recentMatches]);
    });
  };

  if (loading) return <div className="loading">Loading profile...</div>;
  if (!profile) return <div className="error-msg">User not found.</div>;

  return (
    <div className="page">
      <div className={styles.layout}>
        {/* Left: profile card */}
        <div className={styles.profileCard}>
          <div className={styles.avatarWrap}>
            {profile.profileImageUrl
              ? <img src={profile.profileImageUrl} alt={profile.username} className={styles.avatar} />
              : <div className={styles.avatarPlaceholder}>{profile.username[0].toUpperCase()}</div>}
            {isOwner && (
              <>
                <button className={styles.changeAvatarBtn} onClick={() => fileRef.current.click()}>Change photo</button>
                <input type="file" ref={fileRef} hidden accept="image/*" onChange={handleAvatar} />
              </>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleSave} className={styles.editForm}>
              <div className="form-group">
                <label>Username</label>
                <input className="input" value={form.username} onChange={(e) => setForm(f => ({ ...f, username: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Bio</label>
                <textarea className="input" value={form.bio} onChange={(e) => setForm(f => ({ ...f, bio: e.target.value }))} rows={3} maxLength={300} />
              </div>
              <div className="form-group">
                <label>Age</label>
                <input className="input" type="number" value={form.age} onChange={(e) => setForm(f => ({ ...f, age: e.target.value }))} min={18} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn primary" type="submit">Save</button>
                <button className="btn ghost" type="button" onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <h1 className={styles.username}>{profile.username}
                {profile.role === 'admin' && <span className="badge admin" style={{ marginLeft: 8 }}>Admin</span>}
              </h1>
              {profile.email && <p className={styles.email}>{profile.email}</p>}
              <p className={styles.bio}>{profile.bio || 'No bio set.'}</p>
              {isOwner && <button className="btn ghost" onClick={handleEdit}>Edit profile</button>}
            </>
          )}

          {msg && <div className="success-msg" style={{ marginTop: 12 }}>{msg}</div>}

          {/* Elo ratings */}
          <div className={styles.eloSection}>
            <h3>Elo Ratings</h3>
            <div className={styles.eloGrid}>
              <div><span>10s</span><strong>{profile.eloRating?.tc10 || 1000}</strong></div>
              <div><span>30s</span><strong>{profile.eloRating?.tc30 || 1000}</strong></div>
              <div><span>90s</span><strong>{profile.eloRating?.tc90 || 1000}</strong></div>
            </div>
          </div>

          {/* Points */}
          {isOwner && (
            <div className={styles.pointsSection}>
              <h3>Points</h3>
              <strong style={{ fontSize: '1.4rem', color: 'var(--success)' }}>{profile.points}</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>+100 weekly</p>
            </div>
          )}

          {/* Trophies */}
          {profile.trophies?.length > 0 && (
            <div className={styles.trophies}>
              <h3>Trophies</h3>
              {profile.trophies.map((tr, i) => (
                <div key={i} className={styles.trophy}>
                  {tr.imageUrl && <img src={tr.imageUrl} alt={tr.title} />}
                  <span>{tr.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: stats + recent matches */}
        <div>
          {stats && (
            <div className={styles.statsGrid}>
              <div className="card"><div className={styles.statNum}>{stats.totalGames}</div><div className={styles.statLabel}>Total games</div></div>
              <div className="card"><div className={styles.statNum} style={{ color: 'var(--success)' }}>{stats.wins}</div><div className={styles.statLabel}>Wins (last 30d)</div></div>
              <div className="card"><div className={styles.statNum} style={{ color: 'var(--danger)' }}>{stats.losses}</div><div className={styles.statLabel}>Losses (last 30d)</div></div>
            </div>
          )}

          <h2 style={{ margin: '24px 0 12px' }}>Recent Games</h2>
          {recentMatches.length === 0 ? <div className="empty">No games played yet.</div> : (
            <>
              <div className={styles.matchList}>
                {recentMatches.map((m) => {
                  const won = String(m.outcome?.winner) === id;
                  return (
                    <Link to={`/game/${m._id}`} key={m._id} className={styles.matchRow}>
                      <span className={`badge ${won ? 'in-progress' : 'cancelled'}`}>{won ? 'Win' : 'Loss'}</span>
                      <span>{m.variant?.rounds}R · {m.variant?.timeControl}s</span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{m.endedAt ? new Date(m.endedAt).toLocaleDateString() : ''}</span>
                    </Link>
                  );
                })}
              </div>
              <button className="btn ghost" onClick={loadMore} style={{ marginTop: 12 }}>Load more</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
