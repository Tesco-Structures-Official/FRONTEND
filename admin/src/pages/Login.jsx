import { useState } from 'react';
import { useApp } from '../context';
import { Logo } from '../components/Layout';

export default function Login() {
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password, remember);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <section className="login-brand">
        <Logo />
        <div className="login-pitch">
          <span className="eyebrow">WEBSITE ADMIN</span>
          <p className="login-headline">Manage your website without touching code.</p>
          <p className="login-sub">Enquiries, blogs, gallery photos, job openings and SEO for tescostructures.com.</p>
        </div>
        <p className="login-foot">© Tesco Structures · Chennai</p>
      </section>
      <section className="login-form-wrap">
        <form className="login-form" onSubmit={submit}>
          <div>
            <h1>Sign in</h1>
            <p className="muted">Use your admin email and password.</p>
          </div>
          {error && <p className="alert alert-error" role="alert">{error}</p>}
          <label className="field">
            <span>Email</span>
            <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@tescostructures.com" />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Keep me signed in on this computer
          </label>
          <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? <><span className="spinner spinner--sm" aria-hidden="true" /> Signing in…</> : 'Sign in'}
          </button>
        </form>
      </section>
    </div>
  );
}
