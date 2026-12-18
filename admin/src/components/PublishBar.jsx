import { useState } from 'react';
import { UploadCloud, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../context';
import Modal from './Modal';
import { timeAgo } from '../format';

export default function PublishBar() {
  const { publish, refresh, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const count = (publish?.pending?.length || 0);
  const has = publish?.hasChanges;

  const run = async () => {
    setBusy(true);
    try {
      const res = await api('/api/admin/publish', { method: 'POST' });
      setDone(res);
      await refresh();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const close = () => { setOpen(false); setDone(null); };

  return (
    <div className="publishbar">
      <span className="publish-state">
        {has ? (
          <><span className="dot dot--warn" aria-hidden="true" />{count || publish.pendingImages} unpublished change{(count || publish.pendingImages) === 1 ? '' : 's'}</>
        ) : publish?.lastPublishedAt ? (
          <><span className="dot dot--ok" aria-hidden="true" />Website up to date · published {timeAgo(publish.lastPublishedAt)}</>
        ) : (
          <><span className="dot dot--ok" aria-hidden="true" />No unpublished changes</>
        )}
      </span>
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)} disabled={!has}>
        <UploadCloud size={17} aria-hidden="true" /> Publish to website
      </button>

      {open && (
        <Modal title={done ? 'Published' : 'Publish to website'} onClose={close} width={560}>
          {done ? (
            <div className="publish-done">
              <CheckCircle2 size={40} className="ok-icon" aria-hidden="true" />
              <p><strong>{done.changed ? 'Your changes are on their way.' : 'The website already had these changes.'}</strong></p>
              {done.changed && <p className="muted">Vercel is rebuilding tescostructures.com. The changes are usually live in 2–3 minutes.</p>}
              <div className="modal-actions"><button type="button" className="btn btn-primary" onClick={close}>Done</button></div>
            </div>
          ) : (
            <>
              <p className="muted">These changes will go live on tescostructures.com. The website rebuilds with the new content, SEO tags and sitemap.</p>
              <ul className="change-list">
                {(publish?.pending || []).map((p, i) => <li key={i}>{p.text}<small>{timeAgo(p.at)}</small></li>)}
                {publish?.pendingImages > 0 && <li>{publish.pendingImages} new image file{publish.pendingImages === 1 ? '' : 's'}</li>}
              </ul>
              {!publish?.configured && <p className="alert alert-warn">Publishing is not set up on the server yet (GitHub token missing).</p>}
              <div className="modal-actions">
                <button type="button" className="btn" onClick={close}>Cancel</button>
                <button type="button" className="btn btn-primary" onClick={run} disabled={busy}>
                  {busy ? <><span className="spinner spinner--sm" aria-hidden="true" /> Publishing…</> : 'Publish now'}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
