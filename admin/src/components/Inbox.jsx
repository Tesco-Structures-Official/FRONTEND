// Shared list + detail panel for enquiries and job applications.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone, Mail, MessageCircle, Download, Trash2, Search } from 'lucide-react';
import { api, download } from '../api';
import { useApp } from '../context';
import { Loading, Empty, Pill, Tabs } from './ui';
import Modal, { Confirm } from './Modal';
import { timeAgo, dateTime, phoneDigits, cap } from '../format';

export default function Inbox({ kind, label, columns, details, filters = [], emptyText, detailExtra }) {
  const { toast, refresh } = useApp();
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState('all');
  const [extra, setExtra] = useState({});
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const openId = params.get('open');

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (status !== 'all') p.set('status', status);
    for (const [k, v] of Object.entries(extra)) if (v && v !== 'all') p.set(k, v);
    if (q.trim()) p.set('q', q.trim());
    return p.toString();
  }, [status, extra, q]);

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      api(`/api/admin/${kind}?${query}`).then((d) => live && setData(d)).catch((e) => toast(e.message, 'error'));
    }, q ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [kind, query, q, toast]);

  const open = data?.items.find((x) => x._id === openId) || null;
  const setOpen = (id) => {
    const p = new URLSearchParams(params);
    if (id) p.set('open', id); else p.delete('open');
    setParams(p, { replace: true });
  };

  const patch = async (id, body) => {
    try {
      const doc = await api(`/api/admin/${kind}/${id}`, { method: 'PATCH', body });
      setData((d) => ({ ...d, items: d.items.map((x) => (x._id === id ? doc : x)) }));
      if (body.status) {
        toast(`Marked as ${body.status}`);
        api(`/api/admin/${kind}?${query}`).then(setData).catch(() => {});
        refresh();
      }
      return true;
    } catch (e) {
      toast(e.message, 'error');
      return false;
    }
  };

  const remove = async (id) => {
    try {
      await api(`/api/admin/${kind}/${id}`, { method: 'DELETE' });
      setOpen(null);
      setData((d) => ({ ...d, items: d.items.filter((x) => x._id !== id), counts: { ...d.counts, all: d.counts.all - 1 } }));
      toast(`${label} deleted`);
      refresh();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const exportCsv = () => download(`/api/admin/${kind}/export.csv?${query}`, `tesco-${kind}-${new Date().toISOString().slice(0, 10)}.csv`).catch((e) => toast(e.message, 'error'));

  if (!data) return <Loading />;
  const tabs = [{ value: 'all', label: 'All', count: data.counts.all }, ...data.statuses.map((s) => ({ value: s, label: cap(s), count: data.counts[s] }))];

  return (
    <>
      <div className="toolbar">
        <Tabs items={tabs} value={status} onChange={setStatus} label="Filter by status" />
        <div className="toolbar-right">
          {filters.map((f) => (
            <label key={f.key} className="select-inline">
              <span>{f.label}</span>
              <select value={extra[f.key] || 'all'} onChange={(e) => setExtra((x) => ({ ...x, [f.key]: e.target.value }))}>
                <option value="all">All</option>
                {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          ))}
          <label className="search">
            <Search size={16} aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, message…" aria-label={`Search ${kind}`} />
          </label>
          <button type="button" className="btn" onClick={exportCsv} disabled={!data.items.length}><Download size={16} aria-hidden="true" /> Export</button>
        </div>
      </div>

      <section className="card card--flush">
        {data.items.length === 0 ? (
          <Empty title={data.counts.all ? 'Nothing matches these filters' : `No ${kind} yet`}>{data.counts.all ? null : emptyText}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table table--click">
              <thead><tr>{columns.map((c) => <th key={c.label} scope="col" style={{ width: c.width }}>{c.label}</th>)}<th scope="col" style={{ width: '12%' }}>Status</th></tr></thead>
              <tbody>
                {data.items.map((x) => (
                  <tr key={x._id} className={x.status === 'new' ? 'is-new' : ''}>
                    {columns.map((c, i) => i === 0 ? (
                      <th key={c.label} scope="row">
                        <button type="button" className="row-link" onClick={() => setOpen(x._id)}>{c.get(x)}</button>
                        {c.sub && <small>{c.sub(x)}</small>}
                      </th>
                    ) : <td key={c.label} className={c.className}>{c.get(x)}</td>)}
                    <td><Pill value={x.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {open && (
        <Modal title={open.name} onClose={() => setOpen(null)} side width={520}>
          <div className="detail">
            <div className="detail-actions">
              {open.phone && <a className="btn btn-dark" href={`tel:+${phoneDigits(open.phone)}`}><Phone size={16} aria-hidden="true" /> Call</a>}
              {open.phone && <a className="btn" href={`https://wa.me/${phoneDigits(open.phone)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden="true" /> WhatsApp</a>}
              {open.email && <a className="btn" href={`mailto:${open.email}`}><Mail size={16} aria-hidden="true" /> Email</a>}
            </div>
            <dl className="detail-list">
              {details.map((d) => {
                const v = d.get(open);
                return v ? <div key={d.label}><dt>{d.label}</dt><dd className={d.long ? 'pre' : ''}>{v}</dd></div> : null;
              })}
              <div><dt>Received</dt><dd>{dateTime(open.createdAt)} ({timeAgo(open.createdAt)})</dd></div>
            </dl>
            {detailExtra && detailExtra(open)}
            <label className="field">
              <span>Status</span>
              <select value={open.status} onChange={(e) => patch(open._id, { status: e.target.value })}>
                {data.statuses.map((s) => <option key={s} value={s}>{cap(s)}</option>)}
              </select>
            </label>
            <NotesField key={open._id} initial={open.notes} onSave={(notes) => patch(open._id, { notes }).then((ok) => ok && toast('Notes saved'))} />
            <button type="button" className="btn btn-ghost-danger" onClick={() => setConfirm(open)}><Trash2 size={16} aria-hidden="true" /> Delete {label.toLowerCase()}</button>
          </div>
        </Modal>
      )}
      {confirm && (
        <Confirm title={`Delete this ${label.toLowerCase()}?`} message={`${confirm.name}'s ${label.toLowerCase()} will be removed from the admin panel. This can't be undone.`}
          onConfirm={() => remove(confirm._id)} onClose={() => setConfirm(null)} />
      )}
    </>
  );
}

function NotesField({ initial, onSave }) {
  const [notes, setNotes] = useState(initial || '');
  const dirty = notes !== (initial || '');
  return (
    <label className="field">
      <span>Notes (only visible here)</span>
      <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Call summary, quote sent, follow-up date…" />
      {dirty && <button type="button" className="btn btn-primary btn-sm align-start" onClick={() => onSave(notes)}>Save notes</button>}
    </label>
  );
}
