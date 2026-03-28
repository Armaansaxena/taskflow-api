import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: '⬡' },
  { to: '/tasks', label: 'Tasks', icon: '◈' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: 220, background: 'var(--bg-2)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', padding: '24px 0', position: 'fixed',
        top: 0, left: 0, bottom: 0, zIndex: 100,
      }}>
        {/* Logo */}
        <div style={{ padding: '0 24px 32px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: 'var(--accent)', letterSpacing: '-1px' }}>
            task<span style={{ color: 'var(--text)' }}>flow</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>v1.0.0</div>
        </div>

        {/* User info */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%', background: 'var(--accent-dim)',
            border: '1px solid var(--accent)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontFamily: 'var(--font-mono)', fontSize: 14,
            color: 'var(--accent)', marginBottom: 10,
          }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            <span style={{
              background: user?.role === 'admin' ? 'var(--warning-dim)' : 'var(--accent-dim)',
              color: user?.role === 'admin' ? 'var(--warning)' : 'var(--accent)',
              padding: '1px 6px', borderRadius: 3, fontSize: 10, fontFamily: 'var(--font-mono)',
            }}>{user?.role}</span>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '16px 12px' }}>
          {navItems.map(item => (
            <NavLink key={item.to} to={item.to} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
              borderRadius: 'var(--radius)', marginBottom: 4, fontSize: 14, fontWeight: 500,
              color: isActive ? 'var(--accent)' : 'var(--text-dim)',
              background: isActive ? 'var(--accent-dim)' : 'transparent',
              textDecoration: 'none', transition: 'all 0.15s',
            })}>
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}

          {user?.role === 'admin' && (
            <NavLink to="/admin" style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
              borderRadius: 'var(--radius)', marginBottom: 4, fontSize: 14, fontWeight: 500,
              color: isActive ? 'var(--warning)' : 'var(--text-dim)',
              background: isActive ? 'var(--warning-dim)' : 'transparent',
              textDecoration: 'none', transition: 'all 0.15s',
            })}>
              <span style={{ fontSize: 16 }}>⬙</span>
              Admin Panel
            </NavLink>
          )}
        </nav>

        {/* Logout */}
        <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border)' }}>
          <button onClick={handleLogout} style={{
            width: '100%', padding: '10px 12px', borderRadius: 'var(--radius)',
            background: 'transparent', border: '1px solid var(--border)',
            color: 'var(--text-muted)', fontSize: 14, display: 'flex', alignItems: 'center',
            gap: 8, transition: 'all 0.15s', cursor: 'pointer',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--danger)'; e.currentTarget.style.color = 'var(--danger)'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}>
            ↪ Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ marginLeft: 220, flex: 1, padding: '32px 40px', minHeight: '100vh', background: 'var(--bg)' }}>
        <Outlet />
      </main>
    </div>
  );
}
