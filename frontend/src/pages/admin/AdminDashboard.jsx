import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from './AdminLayout';
import styles from './AdminDashboard.module.scss';

const AdminDashboard = () => {
  const { accessToken } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    adminApi.getDashboard(accessToken).then(setData).catch(console.error);
  }, [accessToken]);

  if (!data) return <AdminLayout><div className="loading">Loading dashboard...</div></AdminLayout>;

  return (
    <AdminLayout>
      <h1 style={{ marginBottom: 24 }}>Admin Dashboard</h1>

      {/* Stats */}
      <div className={styles.statsGrid}>
        <div className="card"><div className={styles.num}>{data.newUsers}</div><div className={styles.label}>New users this week</div></div>
        <div className="card"><div className={styles.num}>{data.activeGames}</div><div className={styles.label}>Active games</div></div>
        <div className="card"><div className={styles.num}>{data.gamesThisWeek}</div><div className={styles.label}>Games this week</div></div>
        <div className="card"><div className={styles.num}>{data.activePlayers}</div><div className={styles.label}>Active players this week</div></div>
      </div>

      {/* Quick links */}
      <div className={styles.links}>
        <Link to="/admin/users" className="card">👥 User Administration</Link>
        <Link to="/admin/comments" className="card">💬 Comment Administration</Link>
        <Link to="/admin/tournaments/create" className="card">🏆 Create Tournament</Link>
      </div>

      {/* Security incidents */}
      <div className="card" style={{ marginTop: 24 }}>
        <h2 style={{ marginBottom: 16 }}>Security Incidents (last week)</h2>
        {data.securityIncidents.length === 0
          ? <p className="empty">No incidents recorded.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ color: 'var(--text-muted)', textAlign: 'left' }}>
                  <th style={{ padding: '6px 8px' }}>Type</th>
                  <th style={{ padding: '6px 8px' }}>IP</th>
                  <th style={{ padding: '6px 8px' }}>User Agent</th>
                  <th style={{ padding: '6px 8px' }}>User</th>
                  <th style={{ padding: '6px 8px' }}>Time</th>
                </tr>
              </thead>
              <tbody>
                {data.securityIncidents.map((inc) => (
                  <tr key={inc._id} style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: '6px 8px' }}>
                      <span className={`badge ${inc.type === 'rate-limit' ? 'waiting' : 'cancelled'}`}>{inc.type}</span>
                    </td>
                    <td style={{ padding: '6px 8px', fontFamily: 'monospace' }}>{inc.ip}</td>
                    <td style={{ padding: '6px 8px', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inc.userAgent}</td>
                    <td style={{ padding: '6px 8px' }}>{inc.userId?.username || '—'}</td>
                    <td style={{ padding: '6px 8px', color: 'var(--text-muted)' }}>{new Date(inc.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
