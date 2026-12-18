import { useMemo, useState } from 'react';
import { Pencil, Trash2, Plus, Search, ChevronDown } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../context';
import { PageHeader, Loading, Empty, Pill, Counter, useLoad } from '../components/ui';
import Modal, { Confirm } from '../components/Modal';

const SITE = 'https://www.tescostructures.com';

export default function Seo() {
  return (
    <>
      <PageHeader title="SEO & redirects" subtitle="Titles and descriptions Google shows for each page, and 301 redirects from old addresses. Blog SEO is edited in each blog." />
      <PageSeo />
      <Redirects />
    </>
  );
}

function PageSeo() {
  const { refresh } = useApp();
  const { data, setData } = useLoad('/api/admin/seo/pages');
  const [edit, setEdit] = useState(null);
  if (!data) return <Loading />;
  const done = data.items.filter((p) => p.title && p.description).length;

  return (
    <section className="card card--flush block">
      <div className="card-head">
        <h2>Page SEO</h2>
        <span className="muted small">{done} of {data.items.length} pages complete</span>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr>
            <th scope="col" style={{ width: '24%' }}>Page</th>
            <th scope="col" style={{ width: '44%' }}>Title &amp; description</th>
            <th scope="col" style={{ width: '12%' }}>Status</th>
            <th scope="col" style={{ width: '12%' }}><span className="sr-only">Actions</span></th>
          </tr></thead>
          <tbody>
            {data.items.map((p) => {
              const ok = p.title && p.description;
              return (
                <tr key={p._id}>
                  <th scope="row">{p.name}<small>{p.path}</small></th>
                  <td>{ok ? <><span className="seo-title">{p.title}</span><small className="clamp">{p.description}</small></> : <span className="muted">No title or description yet</span>}</td>
                  <td><Pill value={ok ? 'published' : 'draft'}>{ok ? 'Complete' : 'Needs work'}</Pill></td>
                  <td><button type="button" className="btn btn-sm btn-dark" onClick={() => setEdit(p)}>Edit SEO</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {edit && <PageForm page={edit} onClose={() => setEdit(null)} onSaved={(doc) => { setEdit(null); setData({ ...data, items: data.items.map((x) => (x._id === doc._id ? doc : x)) }); refresh(); }} />}
    </section>
  );
}

function PageForm({ page, onClose, onSaved }) {
  const { toast } = useApp();
  const [f, setF] = useState({ title: page.title, description: page.description, ogImage: page.ogImage || '' });
  const save = async (e) => {
    e.preventDefault();
    try {
      const doc = await api(`/api/admin/seo/pages/${page._id}`, { method: 'PUT', body: f });
      toast('SEO tags saved');
      onSaved(doc);
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <Modal title={`SEO · ${page.name}`} onClose={onClose} width={620}>
      <form className="form" onSubmit={save}>
        {page.optional && <p className="alert alert-info">Once this page has a title and description, it is added to the raw page source for Google, like the other pages.</p>}
        <label className="field"><span className="field-top">Meta title <Counter value={f.title} max={60} /></span>
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required={!page.optional} /></label>
        <label className="field"><span className="field-top">Meta description <Counter value={f.description} max={160} /></span>
          <textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} required={!page.optional} /></label>
        <label className="field"><span>Sharing image <small className="muted">(optional, full https:// address)</small></span>
          <input value={f.ogImage} onChange={(e) => setF({ ...f, ogImage: e.target.value })} placeholder={`${SITE}/images/...`} /></label>
        <p className="muted small">The same title and description are used when the page is shared on WhatsApp, LinkedIn and X.</p>
        <div className="serp">
          <span className="serp-label">Google preview</span>
          <span className="serp-url">tescostructures.com{page.path === '/' ? '' : ` › ${page.path.replace(/^\/|\/$/g, '')}`}</span>
          <span className="serp-title">{f.title || 'Page title'}</span>
          <span className="serp-desc">{f.description || 'Page description'}</span>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  );
}

function Redirects() {
  const { toast, refresh } = useApp();
  const { data, reload } = useLoad('/api/admin/seo/redirects');
  const [form, setForm] = useState({ source: '', destination: '' });
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [showAuto, setShowAuto] = useState(false);

  const items = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data?.items || []).filter((r) => !t || `${r.source} ${r.destination}`.toLowerCase().includes(t));
  }, [data, q]);
  if (!data) return <Loading />;

  const add = async (e) => {
    e.preventDefault();
    try {
      await api('/api/admin/seo/redirects', { method: 'POST', body: form });
      setForm({ source: '', destination: '' });
      toast('Redirect added');
      reload(); refresh();
    } catch (err) { toast(err.message, 'error'); }
  };
  const remove = async (r) => {
    try {
      await api(`/api/admin/seo/redirects/${r._id}`, { method: 'DELETE' });
      toast('Redirect removed');
      reload(); refresh();
    } catch (err) { toast(err.message, 'error'); }
  };

  return (
    <section className="card card--flush block">
      <div className="card-head">
        <h2>301 redirects</h2>
        <span className="muted small">{data.items.length + data.automatic.length} active</span>
      </div>
      <form className="redirect-form" onSubmit={add}>
        <label className="field"><span>Old URL</span><input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="/old-page" required /></label>
        <label className="field"><span>New URL</span><input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} placeholder="/new-page/" required /></label>
        <button type="submit" className="btn btn-primary"><Plus size={16} aria-hidden="true" /> Add redirect</button>
      </form>
      <div className="card-sub">
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search redirects" aria-label="Search redirects" />
        </label>
      </div>
      {items.length === 0 ? <Empty title="No redirects match" /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr>
              <th scope="col" style={{ width: '42%' }}>Old URL</th>
              <th scope="col" style={{ width: '42%' }}>Goes to</th>
              <th scope="col" style={{ width: '16%' }}><span className="sr-only">Actions</span></th>
            </tr></thead>
            <tbody>
              {items.map((r) => (
                <tr key={r._id}>
                  <td className="mono">{r.source}</td>
                  <td className="mono">{r.destination}</td>
                  <td>
                    <div className="icon-row">
                      <button type="button" className="icon-btn" onClick={() => setEdit(r)} aria-label={`Edit redirect from ${r.source}`}><Pencil size={16} /></button>
                      <button type="button" className="icon-btn icon-btn--danger" onClick={() => setConfirm(r)} aria-label={`Delete redirect from ${r.source}`}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="card-foot">
        <button type="button" className="link-btn" onClick={() => setShowAuto(!showAuto)} aria-expanded={showAuto}>
          <ChevronDown size={16} aria-hidden="true" className={showAuto ? 'flip' : ''} /> {data.automatic.length} automatic redirects (address without the ending /)
        </button>
        {showAuto && (
          <ul className="auto-list">
            {data.automatic.map((r) => <li key={r.source} className="mono">{r.source} → {r.destination}</li>)}
          </ul>
        )}
      </div>
      {edit && <RedirectForm r={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); refresh(); }} />}
      {confirm && <Confirm title="Delete this redirect?" message={`${confirm.source} will stop redirecting to ${confirm.destination} once you publish.`} onConfirm={() => remove(confirm)} onClose={() => setConfirm(null)} />}
    </section>
  );
}

function RedirectForm({ r, onClose, onSaved }) {
  const { toast } = useApp();
  const [f, setF] = useState({ source: r.source, destination: r.destination });
  const save = async (e) => {
    e.preventDefault();
    try {
      await api(`/api/admin/seo/redirects/${r._id}`, { method: 'PUT', body: f });
      toast('Redirect saved');
      onSaved();
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <Modal title="Edit redirect" onClose={onClose} width={520}>
      <form className="form" onSubmit={save}>
        <label className="field"><span>Old URL</span><input value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} required /></label>
        <label className="field"><span>New URL</span><input value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })} required /></label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  );
}

