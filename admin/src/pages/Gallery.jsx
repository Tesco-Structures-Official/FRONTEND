import { useRef, useState } from 'react';
import { Upload, Pencil, Trash2, ArrowLeft, ArrowRight, GripVertical, ExternalLink } from 'lucide-react';
import { api } from '../api';
import { useApp } from '../context';
import { PageHeader, Loading, Empty, useLoad } from '../components/ui';
import Modal, { Confirm } from '../components/Modal';

export default function Gallery() {
  const { toast, refresh, imageSrc } = useApp();
  const { data, setData, reload } = useLoad('/api/admin/gallery');
  const [queue, setQueue] = useState(null); // { done, total, current }
  const [edit, setEdit] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [dragId, setDragId] = useState(null);
  const [over, setOver] = useState(false);
  const input = useRef(null);

  if (!data) return <Loading />;
  const items = data.items;
  const thumb = (p) => imageSrc(`/images/gallery/${p.file}-thumb.webp`);

  const upload = async (files) => {
    const all = [...files];
    const list = all.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    const skipped = all.filter((f) => !list.includes(f));
    if (skipped.length) toast(`Skipped ${skipped.map((f) => f.name).join(', ')}: only JPG, PNG or WebP images can be added`, 'error');
    if (!list.length) return;
    let ok = 0;
    for (const [i, file] of list.entries()) {
      setQueue({ done: i, total: list.length, current: file.name });
      const form = new FormData();
      form.append('photo', file);
      try {
        await api('/api/admin/gallery', { method: 'POST', form });
        ok++;
      } catch (e) {
        toast(`${file.name}: ${e.message}`, 'error');
      }
    }
    setQueue(null);
    if (ok) toast(`${ok} photo${ok === 1 ? '' : 's'} added. Give ${ok === 1 ? 'it a title' : 'them titles'}, then publish.`);
    await refresh();
    reload();
  };

  const saveOrder = async (next) => {
    setData({ ...data, items: next });
    try {
      await api('/api/admin/gallery/reorder', { method: 'POST', body: { ids: next.map((p) => p._id) } });
      refresh();
    } catch (e) { toast(e.message, 'error'); reload(); }
  };
  const move = (i, dir) => {
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    saveOrder(next);
  };
  const dropOn = (targetId) => {
    if (!dragId || dragId === targetId) return;
    const next = items.filter((p) => p._id !== dragId);
    const at = next.findIndex((p) => p._id === targetId);
    next.splice(at, 0, items.find((p) => p._id === dragId));
    setDragId(null);
    saveOrder(next);
  };

  const toggle = async (p) => {
    try {
      const doc = await api(`/api/admin/gallery/${p._id}`, { method: 'PUT', body: { visible: !p.visible } });
      setData({ ...data, items: items.map((x) => (x._id === p._id ? doc : x)) });
      refresh();
    } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (p) => {
    try {
      await api(`/api/admin/gallery/${p._id}`, { method: 'DELETE' });
      toast('Photo removed');
      reload(); refresh();
    } catch (e) { toast(e.message, 'error'); }
  };

  const visible = items.filter((p) => p.visible).length;

  return (
    <>
      <PageHeader title="Gallery" subtitle="Photos on tescostructures.com/gallery/. Drag to change the order — the first photo is the large featured one.">
        <a className="btn" href="https://www.tescostructures.com/gallery/" target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden="true" /> View gallery page</a>
      </PageHeader>

      <button type="button" className={`upload-zone ${over ? 'is-over' : ''}`} disabled={Boolean(queue)}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}>
        <span className="upload-icon"><Upload size={24} aria-hidden="true" /></span>
        {queue ? (
          <span><strong>Uploading {queue.done + 1} of {queue.total}…</strong><small>{queue.current}</small></span>
        ) : (
          <span><strong>Drop project photos here, or click to upload</strong><small>JPG, PNG or WebP · several at once · resized and converted to WebP automatically</small></span>
        )}
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />

      <p className="muted gallery-count">{items.length} photo{items.length === 1 ? '' : 's'} · {visible} shown on the website</p>

      {items.length === 0 ? <Empty title="No photos yet">Upload your first project photos above.</Empty> : (
        <section className="gallery-grid" aria-label="Photos">
          {items.map((p, i) => (
            <article key={p._id} className={`card card--flush photo ${p.visible ? '' : 'is-hidden'} ${dragId === p._id ? 'is-dragging' : ''}`}
              draggable onDragStart={() => setDragId(p._id)} onDragEnd={() => setDragId(null)}
              onDragOver={(e) => e.preventDefault()} onDrop={() => dropOn(p._id)}>
              <div className="photo-img">
                <img src={thumb(p)} alt={p.alt} loading="lazy" />
                <span className="photo-num">#{i + 1}</span>
                {i === 0 && <span className="photo-featured">Featured</span>}
                <span className="photo-grip" aria-hidden="true"><GripVertical size={16} /></span>
              </div>
              <div className="photo-text">
                <span className="photo-cat">{p.category}</span>
                <span className="photo-title">{p.title}</span>
              </div>
              <div className="photo-foot">
                <button type="button" className="switch" role="switch" aria-checked={p.visible} onClick={() => toggle(p)}>
                  <span className="switch-track"><span className="switch-knob" /></span>{p.visible ? 'Shown' : 'Hidden'}
                </button>
                <div className="icon-row">
                  <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${p.title} earlier`}><ArrowLeft size={16} /></button>
                  <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move ${p.title} later`}><ArrowRight size={16} /></button>
                  <button type="button" className="icon-btn" onClick={() => setEdit(p)} aria-label={`Edit ${p.title}`}><Pencil size={16} /></button>
                  <button type="button" className="icon-btn icon-btn--danger" onClick={() => setConfirm(p)} aria-label={`Delete ${p.title}`}><Trash2 size={16} /></button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {edit && <PhotoForm photo={edit} categories={data.categories} src={thumb(edit)} onClose={() => setEdit(null)} onSaved={(doc) => { setEdit(null); setData({ ...data, items: items.map((x) => (x._id === doc._id ? doc : x)) }); refresh(); }} />}
      {confirm && <Confirm title="Delete this photo?" message={`“${confirm.title}” will be removed from the gallery when you publish.`} onConfirm={() => remove(confirm)} onClose={() => setConfirm(null)} />}
    </>
  );
}

function PhotoForm({ photo, categories, src, onClose, onSaved }) {
  const { toast } = useApp();
  const [f, setF] = useState({ title: photo.title, category: photo.category, alt: photo.alt });
  const save = async (e) => {
    e.preventDefault();
    try {
      const doc = await api(`/api/admin/gallery/${photo._id}`, { method: 'PUT', body: f });
      toast('Photo details saved');
      onSaved(doc);
    } catch (err) { toast(err.message, 'error'); }
  };
  return (
    <Modal title="Photo details" onClose={onClose} width={560}>
      <form className="form" onSubmit={save}>
        <img src={src} alt="" className="photo-preview" />
        <label className="field"><span>Title (shown on the photo)</span><input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Tensile Car Parking Shed" /></label>
        <label className="field"><span>Category</span>
          <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {[...new Set([...categories, f.category])].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="field"><span>Alt text (describes the photo for Google and screen readers)</span><input value={f.alt} onChange={(e) => setF({ ...f, alt: e.target.value })} /></label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  );
}
