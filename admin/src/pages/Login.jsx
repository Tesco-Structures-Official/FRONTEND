import { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, Inbox, FileText, Images, Search, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { useApp } from '../context';
import { Logo } from '../components/Layout';

const FEATURES = [
  { icon: Inbox, title: 'Enquiries & applications', text: 'Every website form in one inbox' },
  { icon: FileText, title: 'Blogs', text: 'Write, edit and publish with SEO' },
  { icon: Images, title: 'Project gallery', text: 'Upload and arrange site photos' },
  { icon: Search, title: 'SEO & redirects', text: 'Titles, descriptions and 301s' },
];

export default function Login() {
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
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
      <section className="login-brand" aria-label="Tesco Structures">
        <Logo height={56} />
        <div className="login-pitch">
          <span className="eyebrow">Website admin</span>
          <p className="login-headline">Manage <span>tescostructures.com</span> from one place.</p>
          <ul className="login-features">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="login-feature-icon"><Icon size={18} aria-hidden="true" /></span>
                <span><strong>{title}</strong><small>{text}</small></span>
              </li>
            ))}
          </ul>
        </div>
        <div className="login-foot">
          <span>© {new Date().getFullYear()} Tesco Structures · Chennai</span>
          <a href="https://www.tescostructures.com/" target="_blank" rel="noreferrer">tescostructures.com <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </section>

      <section className="login-form-wrap">
        <form className="login-form" onSubmit={submit}>
          <div className="login-mobile-logo"><Logo variant="dark" height={44} /></div>
          <div className="login-title">
            <h1>Welcome back</h1>
            <p className="muted">Sign in to the Tesco Structures admin panel.</p>
          </div>
          {error && <p className="alert alert-error" role="alert">{error}</p>}
          <label className="field">
            <span>Email address</span>
            <span className="input-icon">
              <Mail size={18} aria-hidden="true" />
              <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@tescostructures.com" />
            </span>
          </label>
          <label className="field">
            <span>Password</span>
            <span className="input-icon">
              <Lock size={18} aria-hidden="true" />
              <input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" />
              <button type="button" className="input-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Keep me signed in on this computer
          </label>
          <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? <><span className="spinner spinner--sm" aria-hidden="true" /> Signing in…</> : 'Sign in'}
          </button>
          <p className="login-secure"><ShieldCheck size={16} aria-hidden="true" /> Secure admin access for Tesco Structures staff only.</p>
        </form>
      </section>
    </div>
  );
}
