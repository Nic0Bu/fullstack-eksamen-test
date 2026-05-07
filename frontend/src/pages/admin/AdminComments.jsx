import { useEffect, useState } from 'react';
import { commentApi } from '../../api/commentApi';
import { useAuth } from '../../context/AuthContext';
import AdminLayout from './AdminLayout';

const AdminComments = () => {
  const { accessToken } = useAuth();
  const [comments, setComments] = useState([]);

  const load = async () => {
    const data = await commentApi.getRecent(accessToken);
    setComments(data);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    await commentApi.delete(accessToken, id);
    setComments((prev) => prev.filter((c) => c._id !== id));
  };

  return (
    <AdminLayout>
      <h1 style={{ marginBottom: 20 }}>Comment Administration</h1>
      <div className="card">
        {comments.length === 0 ? <div className="empty">No comments.</div> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {comments.map((c) => (
              <div key={c._id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <strong style={{ fontSize: '0.9rem' }}>{c.authorId?.username || 'Unknown'}</strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 8 }}>
                      on {c.targetType} · {new Date(c.createdAt).toLocaleString()}
                    </span>
                    <p style={{ margin: '4px 0', fontSize: '0.9rem' }}>{c.text}</p>
                  </div>
                  <button className="btn danger" style={{ padding: '4px 12px', fontSize: '0.8rem', flexShrink: 0 }} onClick={() => handleDelete(c._id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminComments;
