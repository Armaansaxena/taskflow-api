import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const STATUSES = ['todo', 'in-progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const statusColor = { todo: 'var(--text-muted)', 'in-progress': 'var(--warning)', done: 'var(--accent)' };
const priorityColor = { low: 'var(--info)', medium: 'var(--warning)', high: 'var(--danger)' };

const emptyForm = { title: '', description: '', status: 'todo', priority: 'medium', dueDate: '', tags: '' };

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState(task ? {
    ...task, dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
    tags: task.tags?.join(', ') || '',
  } : emptyForm);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      const payload = {
        ...form,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        dueDate: form.dueDate || undefined,
      };
      let res;
      if (task) {
        res = await api.put(`/tasks/${task._id}`, payload);
        toast.success('Task updated');
      } else {
        res = await api.post('/tasks', payload);
        toast.success('Task created');
      }
      onSave(res.data.data.task);
      onClose();
    } catch (err) {
      const errs = err.response?.data?.errors;
      if (errs) {
        const fe = {};
        errs.forEach(e => fe[e.field] = e.message);
        setErrors(fe);
      } else {
        toast.error(err.response?.data?.message || 'Failed to save task');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{
        background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
        padding: 32, width: '100%', maxWidth: 520, boxShadow: 'var(--shadow)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>{task ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 20, cursor: 'pointer' }}>×</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6 }}>TITLE *</label>
            <input name="title" value={form.title} onChange={handleChange} placeholder="Task title" required style={errors.title ? { borderColor: 'var(--danger)' } : {}} />
            {errors.title && <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{errors.title}</div>}
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6 }}>DESCRIPTION</label>
            <textarea name="description" value={form.description} onChange={handleChange} placeholder="Optional description..." rows={3}
              style={{ resize: 'vertical', ...(errors.description ? { borderColor: 'var(--danger)' } : {}) }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6 }}>STATUS</label>
              <select name="status" value={form.status} onChange={handleChange}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6 }}>PRIORITY</label>
              <select name="priority" value={form.priority} onChange={handleChange}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6 }}>DUE DATE</label>
              <input name="dueDate" type="date" value={form.dueDate} onChange={handleChange} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 6 }}>TAGS (comma-separated)</label>
              <input name="tags" value={form.tags} onChange={handleChange} placeholder="design, api, urgent" />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" onClick={onClose} style={{
              flex: 1, padding: '11px', borderRadius: 'var(--radius)', background: 'transparent',
              border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 14, cursor: 'pointer',
            }}>Cancel</button>
            <button type="submit" disabled={loading} style={{
              flex: 2, padding: '11px', borderRadius: 'var(--radius)',
              background: loading ? 'var(--bg-3)' : 'var(--accent)',
              color: loading ? 'var(--text-muted)' : '#000',
              border: 'none', fontWeight: 700, fontSize: 14,
              fontFamily: 'var(--font-mono)', cursor: loading ? 'not-allowed' : 'pointer',
            }}>
              {loading ? 'SAVING...' : task ? 'UPDATE →' : 'CREATE →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | task object
  const [filters, setFilters] = useState({ status: '', priority: '', search: '' });
  const [page, setPage] = useState(1);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (filters.status) params.set('status', filters.status);
      if (filters.priority) params.set('priority', filters.priority);
      if (filters.search) params.set('search', filters.search);
      const { data } = await api.get(`/tasks?${params}`);
      setTasks(data.data);
      setPagination(data.pagination);
    } catch (e) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      toast.success('Task deleted');
      fetchTasks();
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const handleSave = () => fetchTasks();

  const handleFilterChange = e => {
    setFilters(f => ({ ...f, [e.target.name]: e.target.value }));
    setPage(1);
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700 }}>Tasks</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 14 }}>
            {pagination.total} task{pagination.total !== 1 ? 's' : ''} total
          </p>
        </div>
        <button onClick={() => setModal('create')} style={{
          padding: '10px 20px', borderRadius: 'var(--radius)', background: 'var(--accent)',
          color: '#000', border: 'none', fontWeight: 700, fontSize: 13,
          fontFamily: 'var(--font-mono)', cursor: 'pointer', letterSpacing: '0.05em',
        }}>+ NEW TASK</button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <input
          name="search" value={filters.search} onChange={handleFilterChange}
          placeholder="Search tasks..." style={{ maxWidth: 240 }}
        />
        <select name="status" value={filters.status} onChange={handleFilterChange} style={{ maxWidth: 160 }}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select name="priority" value={filters.priority} onChange={handleFilterChange} style={{ maxWidth: 160 }}>
          <option value="">All Priorities</option>
          {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* Task list */}
      <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>loading...</div>
        ) : tasks.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>◈</div>
            <div style={{ fontSize: 15, marginBottom: 8 }}>No tasks found</div>
            <div style={{ fontSize: 13 }}>
              <button onClick={() => setModal('create')} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: 13 }}>
                Create your first task →
              </button>
            </div>
          </div>
        ) : (
          tasks.map((task, i) => (
            <div key={task._id} style={{
              padding: '18px 24px', borderBottom: i < tasks.length - 1 ? '1px solid var(--border)' : 'none',
              display: 'flex', alignItems: 'center', gap: 16,
              transition: 'background 0.1s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-3)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              {/* Status dot */}
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: statusColor[task.status], flexShrink: 0 }} />

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 14, fontWeight: 500,
                  color: task.status === 'done' ? 'var(--text-muted)' : 'var(--text)',
                  textDecoration: task.status === 'done' ? 'line-through' : 'none',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>{task.title}</div>
                {task.description && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                    {task.description}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  {task.tags?.map(tag => (
                    <span key={tag} style={{
                      fontSize: 10, padding: '1px 6px', borderRadius: 3,
                      background: 'var(--bg-3)', color: 'var(--text-dim)',
                      fontFamily: 'var(--font-mono)', border: '1px solid var(--border)',
                    }}>{tag}</span>
                  ))}
                  {task.dueDate && (
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      due {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Badges */}
              <span style={{
                fontSize: 11, padding: '3px 8px', borderRadius: 3,
                background: priorityColor[task.priority] + '22', color: priorityColor[task.priority],
                fontFamily: 'var(--font-mono)', flexShrink: 0,
              }}>{task.priority}</span>
              <span style={{
                fontSize: 11, padding: '3px 8px', borderRadius: 3,
                background: 'var(--bg-3)', color: statusColor[task.status],
                fontFamily: 'var(--font-mono)', flexShrink: 0,
              }}>{task.status}</span>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                <button onClick={() => setModal(task)} style={{
                  padding: '6px 12px', borderRadius: 'var(--radius)', background: 'transparent',
                  border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer',
                }}>Edit</button>
                <button onClick={() => handleDelete(task._id)} style={{
                  padding: '6px 12px', borderRadius: 'var(--radius)', background: 'transparent',
                  border: '1px solid var(--border)', color: 'var(--danger)', fontSize: 12, cursor: 'pointer',
                }}>Delete</button>
              </div>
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

      {/* Modal */}
      {modal && (
        <TaskModal
          task={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
