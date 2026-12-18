import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, MapPin, Clock, Paperclip, Download } from 'lucide-react';
import Inbox from '../components/Inbox';
import { PageHeader, Tabs, Loading, Empty, Pill, useLoad } from '../components/ui';
import Modal, { Confirm } from '../components/Modal';
import { api, download } from '../api';
import { useApp } from '../context';
import { timeAgo } from '../format';

export default function Careers() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'jobs' ? 'jobs' : 'applications';
  const setTab = (t) => setParams(t === 'jobs' ? { tab: 'jobs' } : {}, { replace: true });

  return (
    <>
      <PageHeader title="Careers" subtitle="Applications from the Careers page, and the job openings shown in its “Now Hiring” section." />
      <div className="section-tabs">
        <Tabs label="Careers sections" value={tab} onChange={setTab} items={[{ value: 'applications', label: 'Applications' }, { value: 'jobs', label: 'Job openings' }]} />
      </div>
      {tab === 'jobs' ? <Jobs /> : (
        <Inbox
          kind="applications"
          label="Application"
          emptyText="When someone applies on the Careers page, their application appears here."
          columns={[
            { label: 'Applicant', width: '24%', get: (a) => a.name, sub: (a) => [a.phone, a.email].filter(Boolean).join(' · ') },
            { label: 'Applied for', width: '22%', get: (a) => a.role || '—' },
            { label: 'Experience', width: '12%', get: (a) => a.experience || '—' },
            { label: 'Location', width: '12%', get: (a) => a.location || '—' },
            { label: 'Resume', width: '10%', get: (a) => (a.resume ? <span className="resume-chip"><Paperclip size={13} aria-hidden="true" /> Attached</span> : <span className="muted">—</span>) },
            { label: 'Received', width: '12%', className: 'muted nowrap', get: (a) => timeAgo(a.createdAt) },
          ]}
          detailExtra={(a) => <ResumeBox a={a} />}
          details={[
            { label: 'Phone', get: (a) => a.phone },
            { label: 'Email', get: (a) => a.email },
            { label: 'Applied for', get: (a) => a.role },
            { label: 'Preferred location', get: (a) => a.location },
            { label: 'Experience', get: (a) => a.experience },
            { label: 'Message', get: (a) => a.message, long: true },
          ]}
        />
      )}
    </>
  );
}

function ResumeBox({ a }) {
  const { toast } = useApp();
  if (!a.resume) return <p className="muted small">No resume attached.</p>;
  const kb = Math.max(1, Math.round(a.resume.size / 1024));
  return (
    <div className="resume-box">
      <Paperclip size={18} aria-hidden="true" />
      <span className="resume-name"><strong>{a.resume.filename}</strong><small>{kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`}</small></span>
      <button type="button" className="btn btn-sm btn-dark" onClick={() => download(`/api/admin/applications/${a._id}/resume`, a.resume.filename).catch((e) => toast(e.message, 'error'))}>
        <Download size={15} aria-hidden="true" /> Download
      </button>
    </div>
  );
}

const BLANK = { title: '', category: 'Engineering', location: 'Chennai', type: 'Full-time', desc: '', isOpen: true };

function Jobs() {
  const { toast, refresh } = useApp();
  const { data, setData, reload } = useLoad('/api/admin/jobs');
  const [edit, setEdit] = useState(null);
  const [confirm, setConfirm] = useState(null);
  if (!data) return <Loading />;
  const items = data.items;

  const move = async (i, dir) => {
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setData({ ...data, items: next });
    try {
      await api('/api/admin/jobs/reorder', { method: 'POST', body: { ids: next.map((j) => j._id) } });
      refresh();
    } catch (e) { toast(e.message, 'error'); reload(); }
  };

  const remove = async (job) => {
    try {
      await api(`/api/admin/jobs/${job._id}`, { method: 'DELETE' });
      toast('Job opening removed');
      reload(); refresh();
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <div className="toolbar">
        <p className="muted">{items.filter((j) => j.isOpen).length} open on the website · use the arrows to change the order</p>
        <button type="button" className="btn btn-primary" onClick={() => setEdit(BLANK)}><Plus size={17} aria-hidden="true" /> Add job opening</button>
      </div>
      {items.length === 0 ? <Empty title="No job openings">Add one and publish to show it on the Careers page.</Empty> : (
        <div className="job-grid">
          {items.map((j, i) => (
            <article key={j._id} className={`card job ${j.isOpen ? '' : 'is-closed'}`}>
              <div className="job-top">
                <h3>{j.title}</h3>
                <Pill value={j.isOpen ? 'open' : 'closed'}>{j.isOpen ? 'Open' : 'Closed'}</Pill>
              </div>
              <p className="job-meta"><span>{j.category}</span><span><MapPin size={13} aria-hidden="true" /> {j.location}</span><span><Clock size={13} aria-hidden="true" /> {j.type}</span></p>
              <p className="job-desc">{j.desc}</p>
              <div className="job-foot">
                <span className="muted">{j.applications} application{j.applications === 1 ? '' : 's'}</span>
                <div className="icon-row">
                  <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${j.title} up`}><ArrowUp size={16} /></button>
                  <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move ${j.title} down`}><ArrowDown size={16} /></button>
                  <button type="button" className="icon-btn" onClick={() => setEdit(j)} aria-label={`Edit ${j.title}`}><Pencil size={16} /></button>
                  <button type="button" className="icon-btn icon-btn--danger" onClick={() => setConfirm(j)} aria-label={`Delete ${j.title}`}><Trash2 size={16} /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {edit && <JobForm job={edit} categories={data.categories} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); refresh(); }} />}
      {confirm && <Confirm title="Delete this job opening?" message={`“${confirm.title}” will be removed from the Careers page when you publish. To hide it for a while instead, edit it and mark it closed.`} onConfirm={() => remove(confirm)} onClose={() => setConfirm(null)} />}
    </>
  );
}

function JobForm({ job, categories, onClose, onSaved }) {
  const { toast } = useApp();
  const [f, setF] = useState(job);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (job._id) await api(`/api/admin/jobs/${job._id}`, { method: 'PUT', body: f });
      else await api('/api/admin/jobs', { method: 'POST', body: f });
      toast(job._id ? 'Job opening saved' : 'Job opening added');
      onSaved();
    } catch (err) { toast(err.message, 'error'); setBusy(false); }
  };

  return (
    <Modal title={job._id ? 'Edit job opening' : 'Add job opening'} onClose={onClose} width={560}>
      <form className="form" onSubmit={save}>
        <label className="field"><span>Job title</span><input required value={f.title} onChange={set('title')} placeholder="Site Engineer" /></label>
        <div className="form-row">
          <label className="field"><span>Category</span>
            <select value={f.category} onChange={set('category')}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="field"><span>Location</span><input required value={f.location} onChange={set('location')} /></label>
          <label className="field"><span>Type</span>
            <select value={f.type} onChange={set('type')}>{['Full-time', 'Part-time', 'Contract', 'Internship'].map((t) => <option key={t}>{t}</option>)}</select>
          </label>
        </div>
        <label className="field"><span>Short description</span><textarea required rows={3} value={f.desc} onChange={set('desc')} maxLength={600} /></label>
        <label className="check"><input type="checkbox" checked={f.isOpen} onChange={set('isOpen')} /> Show on the Careers page (open)</label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{job._id ? 'Save' : 'Add opening'}</button>
        </div>
      </form>
    </Modal>
  );
}
