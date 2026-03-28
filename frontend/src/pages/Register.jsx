import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      const user = await register(form.name, form.email, form.password);
      toast.success(`Welcome, ${user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      const errs = err.response?.data?.errors;
      if (errs) {
        const fieldErrors = {};
        errs.forEach(e => { fieldErrors[e.field] = e.message; });
        setErrors(fieldErrors);
      } else {
        toast.error(err.response?.data?.message || 'Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const strength = (pw) => {
    if (!pw) return 0;
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  };
  const pw_strength = strength(form.password);
  const strengthColors = ['var(--danger)', 'var(--danger)', 'var(--warning)', 'var(--accent)', 'var(--accent)'];
  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: 24,
    }}>
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0,
        backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
        backgroundSize: '40px 40px', opacity: 0.3,
      }} />

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 700, color: 'var(--accent)', letterSpacing: '-2px' }}>
            task<span style={{ color: 'var(--text)' }}>flow</span>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>Create your workspace</div>
        </div>

        <form onSubmit={handleSubmit} style={{
          background: 'var(--bg-2)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)', padding: 32, boxShadow: 'var(--shadow)',
        }}>
          {[
            { name: 'name', label: 'FULL NAME', type: 'text', placeholder: 'John Doe' },
            { name: 'email', label: 'EMAIL', type: 'email', placeholder: 'you@example.com' },
            { name: 'password', label: 'PASSWORD', type: 'password', placeholder: '••••••••' },
          ].map(field => (
            <div key={field.name} style={{ marginBottom: field.name === 'password' ? 8 : 20 }}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 8, letterSpacing: '0.05em' }}>
                {field.label}
              </label>
              <input
                name={field.name} type={field.type} value={form[field.name]}
                onChange={handleChange} placeholder={field.placeholder} required
                style={errors[field.name] ? { borderColor: 'var(--danger)' } : {}}
              />
              {errors[field.name] && <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>{errors[field.name]}</div>}
            </div>
          ))}

          {/* Password strength */}
          {form.password && (
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                {[1,2,3,4].map(i => (
                  <div key={i} style={{
                    flex: 1, height: 3, borderRadius: 2,
                    background: i <= pw_strength ? strengthColors[pw_strength] : 'var(--border)',
                    transition: 'background 0.2s',
                  }} />
                ))}
              </div>
              <div style={{ fontSize: 11, color: strengthColors[pw_strength], fontFamily: 'var(--font-mono)' }}>
                {strengthLabels[pw_strength]}
              </div>
            </div>
          )}

          <button type="submit" disabled={loading} style={{
            width: '100%', padding: '12px', borderRadius: 'var(--radius)',
            background: loading ? 'var(--bg-3)' : 'var(--accent)',
            color: loading ? 'var(--text-muted)' : '#000',
            border: 'none', fontWeight: 700, fontSize: 14,
            fontFamily: 'var(--font-mono)', letterSpacing: '0.05em',
            cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
          }}>
            {loading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT →'}
          </button>

          <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-muted)' }}>
            Already have an account? <Link to="/login" style={{ color: 'var(--accent)' }}>Sign in</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
