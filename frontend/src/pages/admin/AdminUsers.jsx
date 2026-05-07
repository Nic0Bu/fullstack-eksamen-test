import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { userApi } from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from './AdminLayout';
import styles from './AdminUsers.module.scss';

const AdminUsers = () => {
  const { accessToken } = useAuth();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const LIMIT = 20;

  const load = async () => {
    const data = await userApi.getAllUsers(accessToken, { search, page, limit: LIMIT });
    setUsers(data.users);
    setTotal(data.total);
  };

  useEffect(() => { load(); }, [search, page]);

  const handleBan = async (id) => {
    await userApi.ban(accessToken, id);
    await load();
  };

  const handleMakeAdmin = async (id) => {
    await userApi.makeAdmin(accessToken, id);
    await load();
  };

  const pages = Math.ceil(total / LIMIT);

  return (
    <AdminLayout>
      <h1 style={{ marginBottom: 20 }}>User Administration</h1>
      <div style={{ marginBottom: 16 }}>
        <input className="input" placeholder="Search by username or email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} style={{ maxWidth: 360 }} />
      </div>
      <div className="card">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
              <th style={{ padding: '8px' }}>Username</th>
              <th style={{ padding: '8px' }}>Email</th>
              <th style={{ padding: '8px' }}>Role</th>
              <th style={{ padding: '8px' }}>Status</th>
              <th style={{ padding: '8px' }}>Elo (30s)</th>
              <th style={{ padding: '8px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} style={{ borderTop: '1px solid var(--border)' }}>
                <td style={{ padding: '8px' }}><Link to={`/profile/${u._id}`}>{u.username}</Link></td>
                <td style={{ padding: '8px', color: 'var(--text-muted)' }}>{u.email}</td>
                <td style={{ padding: '8px' }}><span className={`badge ${u.role === 'admin' ? 'admin' : ''}`}>{u.role}</span></td>
                <td style={{ padding: '8px' }}>{u.isBanned ? <span className="badge cancelled">Banned</span> : <span className="badge in-progress">Active</span>}</td>
                <td style={{ padding: '8px' }}>{u.eloRating?.tc30 || 1000}</td>
                <td style={{ padding: '8px' }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn ghost" style={{ padding: '4px 10px', fontSize: '0.8rem' }} onClick={() => handleBan(u._id)}>
                      {u.isBanned ? 'Unban' : 'Ban'}
                    </button>
                    <button className="btn ghost" style={{ padding: '4px 10px', fontSize: '0.8rem' }} onClick={() => handleMakeAdmin(u._id)}>
                      {u.role === 'admin' ? 'Revoke admin' : 'Make admin'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pagination">
          <button onClick={() => setPage(p => p - 1)} disabled={page === 1}>← Prev</button>
          {Array.from({ length: Math.min(pages, 5) }, (_, i) => i + 1).map((p) => (
            <button key={p} className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{p}</button>
          ))}
          <button onClick={() => setPage(p => p + 1)} disabled={page === pages}>Next →</button>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminUsers;
