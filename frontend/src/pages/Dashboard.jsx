import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const StatCard = ({ label, value, color, icon }) => (
  <div style={{
    background: 'var(--bg-2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: '24px', position: 'relative', overflow: 'hidden',
  }}>
    <div style={{
      position: 'absolute', top: 0, left: 0, right: 0, height: 2,
      background: color,
    }} />
    <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 36, fontWeight: 700, color }}>{value ?? '—'}</div>
    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, tasksRes] = await Promise.all([
          api.get('/tasks/stats'),
          api.get('/tasks?limit=5&sortBy=createdAt&order=desc'),
        ]);
        setStats(statsRes.data.data.stats);
        setRecentTasks(tasksRes.data.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const statusColor = { todo: 'var(--text-muted)', 'in-progress': 'var(--warning)', done: 'var(--accent)' };
  const priorityColor = { low: 'var(--info)', medium: 'var(--warning)', high: 'var(--danger)' };

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6 }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: 'var(--text)' }}>
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
          <span style={{ color: 'var(--accent)' }}>{user?.name?.split(' ')[0]}</span> 👋
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>Here's what's happening with your tasks today.</p>
      </div>

      {/* Stats */}
      {loading ? (
        <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 14 }}>Loading stats...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 40 }}>
          <StatCard label="Total Tasks" value={stats?.total} color="var(--text)" icon="◈" />
          <StatCard label="To Do" value={stats?.todo} color="var(--text-muted)" icon="○" />
          <StatCard label="In Progress" value={stats?.inProgress} color="var(--warning)" icon="◑" />
          <StatCard label="Completed" value={stats?.done} color="var(--accent)" icon="●" />
        </div>
      )}

      {/* Recent Tasks */}
      <div style={{
        background: 'var(--bg-2)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)', overflow: 'hidden',
      }}>
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
            RECENT TASKS
          </div>
          <Link to="/tasks" style={{ fontSize: 13, color: 'var(--accent)' }}>View all →</Link>
        </div>

        {recentTasks.length === 0 ? (
          <div style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
            No tasks yet.{' '}
            <Link to="/tasks" style={{ color: 'var(--accent)' }}>Create your first task</Link>
          </div>
        ) : (
          recentTasks.map((task, i) => (
            <div key={task._id} style={{
              padding: '16px 24px',
              borderBottom: i < recentTasks.length - 1 ? '1px solid var(--border)' : 'none',
              display: 'flex', alignItems: 'center', gap: 16,
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: statusColor[task.status], flexShrink: 0,
              }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: task.status === 'done' ? 'var(--text-muted)' : 'var(--text)',
                  textDecoration: task.status === 'done' ? 'line-through' : 'none' }}>
                  {task.title}
                </div>
                {task.description && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', maxWidth: 400 }}>
                    {task.description}
                  </div>
                )}
              </div>
              <span style={{
                fontSize: 11, padding: '3px 8px', borderRadius: 3,
                background: priorityColor[task.priority] + '22',
                color: priorityColor[task.priority],
                fontFamily: 'var(--font-mono)',
              }}>{task.priority}</span>
              <span style={{
                fontSize: 11, padding: '3px 8px', borderRadius: 3,
                background: 'var(--bg-3)', color: 'var(--text-muted)',
                fontFamily: 'var(--font-mono)',
              }}>{task.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
