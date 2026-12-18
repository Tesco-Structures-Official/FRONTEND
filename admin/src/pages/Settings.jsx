import { useState } from 'react';
import { api, API_URL } from '../api';
import { useApp } from '../context';
import { PageHeader, Loading, useLoad } from '../components/ui';
import { dateTime } from '../format';

export default function Settings() {
  const { user, toast } = useApp();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const { data: log } = useLoad('/api/admin/publish/log');

  const save = async (e) => {
    e.preventDefault();
    if (f.newPassword !== f.confirm) { toast('The new passwords do not match', 'error'); return; }
    setBusy(true);
    try {
      await api('/api/auth/password', { method: 'POST', body: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      setF({ currentPassword: '', newPassword: '', confirm: '' });
      toast('Password changed');
    } catch (err) { toast(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <>
      <PageHeader title="Settings" subtitle={`Signed in as ${user?.email}`} />
      <div className="split">
        <section className="card form split-side">
          <h2>Change password</h2>
          <form className="form" onSubmit={save}>
            <label className="field"><span>Current password</span><input type="password" autoComplete="current-password" required value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></label>
            <label className="field"><span>New password <small className="muted">(at least 8 characters)</small></span><input type="password" autoComplete="new-password" minLength={8} required value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></label>
            <label className="field"><span>Repeat new password</span><input type="password" autoComplete="new-password" minLength={8} required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></label>
            <button type="submit" className="btn btn-primary align-start" disabled={busy}>Change password</button>
          </form>
        </section>
        <section className="card card--flush split-main">
          <div className="card-head"><h2>Publish history</h2></div>
          {!log ? <Loading /> : log.items.length === 0 ? <p className="muted pad">Nothing published from the admin panel yet.</p> : (
            <ul className="history">
              {log.items.map((l) => (
                <li key={l._id}>
                  <div className="history-top"><strong>{dateTime(l.at)}</strong><span className="muted small">{l.by}</span></div>
                  <ul>{l.changes.slice(0, 8).map((c, i) => <li key={i}>{c}</li>)}{l.changes.length > 8 && <li>and {l.changes.length - 8} more</li>}</ul>
                  {l.images > 0 && <span className="muted small">{l.images} image file{l.images === 1 ? '' : 's'}</span>}
                </li>
              ))}
            </ul>
          )}
          <p className="muted small pad">API: {API_URL}</p>
        </section>
      </div>
    </>
  );
}
