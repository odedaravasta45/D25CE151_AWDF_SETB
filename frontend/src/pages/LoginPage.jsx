import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, PackageCheck, ShieldCheck, Sparkles } from 'lucide-react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  if (token) {
    const home = role === 'admin' ? '/admin' : role === 'agent' ? '/agent' : '/my-parcels';
    return <Navigate to={home} replace />;
  }

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (mode === 'register') {
        await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(form) });
      }
      const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, password: form.password })
      });
      login(result.data);
      const home = result.data.customer.role === 'admin'
        ? '/admin'
        : result.data.customer.role === 'agent' ? '/agent' : '/my-parcels';
      navigate(home);
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-copy" id="how-it-works">
        <div className="copy-orbit orbit-one" /><div className="copy-orbit orbit-two" />
        <div className="copy-content">
          <div className="hero-kicker"><Sparkles size={14} /> PARCEL DELIVERY, REIMAGINED</div>
          <h1>Every delivery<br />has a <em>destination.</em></h1>
          <p>Book in seconds. Follow every mile. SwiftParcel brings your deliveries into clear view.</p>
          <div className="hero-proof">
            <div className="proof-item"><span className="proof-icon"><PackageCheck size={18} /></span><span><b>Know where it is</b><small>Live status, no guesswork</small></span></div>
            <div className="proof-item"><span className="proof-icon"><ShieldCheck size={18} /></span><span><b>Handled with care</b><small>Trusted regional delivery</small></span></div>
          </div>
          <div className="hero-stamp"><span>SP</span><small>DELIVERY<br />IN MOTION</small></div>
        </div>
        <div className="hero-bottom"><span>BUILT FOR THE WAY YOU SEND</span><span>01 — 03</span></div>
      </section>
      <section className="auth-panel">
        <div className="mobile-brand"><span className="brand-mark"><PackageCheck size={19} /></span> swift<span>parcel</span></div>
        <div className="auth-form-wrap">
          <div className="form-topline"><span>YOUR DELIVERY DESK</span><span className="online-indicator">SERVICE ONLINE</span></div>
          <h2>{mode === 'login' ? 'Welcome back.' : 'Let’s get moving.'}</h2>
          <p className="form-subtitle">{mode === 'login' ? 'Sign in to pick up where you left off.' : 'Create your account and send your first parcel.'}</p>
          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && <label>Full name<input name="name" value={form.name} onChange={update} placeholder="e.g. Anaya Shah" autoComplete="name" required /></label>}
            <label>Email address<input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" autoComplete="email" required /></label>
            {mode === 'register' && <label>Phone number <span className="optional">(optional)</span><input name="phone" type="tel" value={form.phone} onChange={update} placeholder="+91 98765 43210" autoComplete="tel" /></label>}
            <label>Password<input name="password" type="password" value={form.password} onChange={update} placeholder="At least 8 characters" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required /></label>
            {error && <div className="form-alert" role="alert">{error}</div>}
            <button className="primary-button auth-submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in to SwiftParcel' : 'Create account'}<ArrowRight size={17} /></button>
          </form>
          <div className="auth-switch">
            {mode === 'login' ? <>New to SwiftParcel? <button onClick={() => { setMode('register'); setError(''); }}>Create an account <ArrowUpRight size={13} /></button></> :
              <>Already have an account? <button onClick={() => { setMode('login'); setError(''); }}>Sign in <ArrowUpRight size={13} /></button></>}
          </div>
          <div className="secure-note"><Check size={14} /> Your account details are encrypted and secure.</div>
        </div>
        <div className="auth-footer"><span>SWIFTPARCEL © 2026</span><Link to="/">PRIVACY & SECURITY</Link></div>
      </section>
    </main>
  );
}
