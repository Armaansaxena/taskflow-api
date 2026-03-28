import { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function AdminPanel() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/tasks/admin/users?page=${page}&limit=10`);
      setUsers(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, [page]);

  const toggleStatus = async (id) => {
    try {
      const { data } = await api.patch(`/tasks/admin/users/${id}/toggle`);
      toast.success(data.message);
      setUsers(u => u.map(usr => usr._id === id ? data.data.user : usr));
    } catch {
      toast.error('Failed to update user');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px',
          borderRadius: 3, background: 'var(--warning-dim)', border: '1px solid var(--warning)',
          color: 'var(--warning)', fontFamily: 'var(--font-mono)', fontSize: 11, marginBottom: 12,
        }}>⬙ ADMIN PANEL</div>
        <h1 style={{ fontSize: 28, fontWeight: 700 }}>User Management</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 14 }}>
          {pagination.total} registered user{pagination.total !== 1 ? 's' : ''}
        </p>
      </div>

      <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        {/* Table header */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr auto auto auto', gap: 16,
          padding: '12px 24px', borderBottom: '1px solid var(--border)',
          fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.08em',
        }}>
          <div>NAME / EMAIL</div>
          <div>JOINED</div>
          <div>ROLE</div>
          <div>STATUS</div>
          <div>ACTION</div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>loading...</div>
        ) : users.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No users found</div>
        ) : (
          users.map((user, i) => (
            <div key={user._id} style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr auto auto auto', gap: 16,
              alignItems: 'center', padding: '16px 24px',
              borderBottom: i < users.length - 1 ? '1px solid var(--border)' : 'none',
              background: user._id === currentUser._id ? 'var(--accent-dim)' : 'transparent',
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>{user.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user.email}</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {new Date(user.createdAt).toLocaleDateString()}
              </div>
              <span style={{
                padding: '3px 8px', borderRadius: 3, fontSize: 11, fontFamily: 'var(--font-mono)',
                background: user.role === 'admin' ? 'var(--warning-dim)' : 'var(--bg-3)',
                color: user.role === 'admin' ? 'var(--warning)' : 'var(--text-muted)',
              }}>{user.role}</span>
              <span style={{
                padding: '3px 8px', borderRadius: 3, fontSize: 11, fontFamily: 'var(--font-mono)',
                background: user.isActive ? 'var(--accent-dim)' : 'var(--danger-dim)',
                color: user.isActive ? 'var(--accent)' : 'var(--danger)',
              }}>{user.isActive ? 'active' : 'inactive'}</span>
              <button
                onClick={() => toggleStatus(user._id)}
                disabled={user._id === currentUser._id}
                style={{
                  padding: '6px 14px', borderRadius: 'var(--radius)', fontSize: 12, cursor: user._id === currentUser._id ? 'not-allowed' : 'pointer',
                  background: 'transparent', fontFamily: 'var(--font-mono)',
                  border: `1px solid ${user._id === currentUser._id ? 'var(--border)' : user.isActive ? 'var(--danger)' : 'var(--accent)'}`,
                  color: user._id === currentUser._id ? 'var(--text-muted)' : user.isActive ? 'var(--danger)' : 'var(--accent)',
                  opacity: user._id === currentUser._id ? 0.5 : 1,
                }}>
                {user.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} style={{
            padding: '8px 16px', borderRadius: 'var(--radius)', background: 'var(--bg-2)',
            border: '1px solid var(--border)', color: page === 1 ? 'var(--text-muted)' : 'var(--text)',
            cursor: page === 1 ? 'not-allowed' : 'pointer', fontSize: 13,
          }}>← Prev</button>
          <span style={{ padding: '8px 16px', color: 'var(--text-muted)', fontSize: 13 }}>
            {page} / {pagination.totalPages}
          </span>
          <button disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)} style={{
            padding: '8px 16px', borderRadius: 'var(--radius)', background: 'var(--bg-2)',
            border: '1px solid var(--border)', color: page >= pagination.totalPages ? 'var(--text-muted)' : 'var(--text)',
            cursor: page >= pagination.totalPages ? 'not-allowed' : 'pointer', fontSize: 13,
          }}>Next →</button>
        </div>
      )}
    </div>
  );
}
