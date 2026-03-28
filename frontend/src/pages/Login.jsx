import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      const errs = err.response?.data?.errors;
      if (errs) {
        const fieldErrors = {};
        errs.forEach(e => { fieldErrors[e.field] = e.message; });
        setErrors(fieldErrors);
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: 24,
    }}>
      {/* Background grid */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0,
        backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
        backgroundSize: '40px 40px', opacity: 0.3,
      }} />

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 400 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 700, color: 'var(--accent)', letterSpacing: '-2px' }}>
            task<span style={{ color: 'var(--text)' }}>flow</span>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>Sign in to your workspace</div>
        </div>

        <form onSubmit={handleSubmit} style={{
          background: 'var(--bg-2)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)', padding: 32, boxShadow: 'var(--shadow)',
        }}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 8, letterSpacing: '0.05em' }}>EMAIL</label>
            <input
              name="email" type="email" value={form.email}
              onChange={handleChange} placeholder="you@example.com" required
              style={errors.email ? { borderColor: 'var(--danger)' } : {}}
            />
            {errors.email && <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{errors.email}</div>}
          </div>

          <div style={{ marginBottom: 28 }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 8, letterSpacing: '0.05em' }}>PASSWORD</label>
            <input
              name="password" type="password" value={form.password}
              onChange={handleChange} placeholder="••••••••" required
              style={errors.password ? { borderColor: 'var(--danger)' } : {}}
            />
            {errors.password && <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{errors.password}</div>}
          </div>

          <button type="submit" disabled={loading} style={{
            width: '100%', padding: '12px', borderRadius: 'var(--radius)',
            background: loading ? 'var(--bg-3)' : 'var(--accent)',
            color: loading ? 'var(--text-muted)' : '#000',
            border: 'none', fontWeight: 700, fontSize: 14,
            fontFamily: 'var(--font-mono)', letterSpacing: '0.05em',
            cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
          }}>
            {loading ? 'SIGNING IN...' : 'SIGN IN →'}
          </button>

          <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-muted)' }}>
            No account? <Link to="/register" style={{ color: 'var(--accent)' }}>Create one</Link>
          </div>
        </form>

        {/* Demo hint */}
        <div style={{
          marginTop: 16, padding: '12px 16px', borderRadius: 'var(--radius)',
          background: 'var(--info-dim)', border: '1px solid var(--info)',
          fontSize: 12, color: 'var(--info)', fontFamily: 'var(--font-mono)',
        }}>
          💡 Register to create an account or use existing credentials
        </div>
      </div>
    </div>
  );
}
