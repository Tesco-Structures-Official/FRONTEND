import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, Trash2, Wand2, ExternalLink } from 'lucide-react';
import { api, mediaUrl } from '../api';
import { useApp } from '../context';
import { Loading, Counter, Pill } from '../components/ui';
import RichEditor from '../components/RichEditor';
import { Confirm } from '../components/Modal';

const SITE = 'https://www.tescostructures.com';
const CATEGORIES = ['PEB Structures', 'Tensile Structures', 'Roofing', 'Civil Engineering'];

const slugify = (t) => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
const today = () => new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

const EMPTY = {
  title: '', slug: '', category: 'Tensile Structures', desc: '', date: today(), image: '', innerImage: '',
  metaTitle: '', metaDescription: '', canonical: '', html: '', link: '', schemas: [], status: 'draft',
};

export default function BlogEditor() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { toast, refresh } = useApp();
  const [post, setPost] = useState(isNew ? EMPTY : null);
  const [schemaText, setSchemaText] = useState('');
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState({});
  const previewToPath = useRef({});

  useEffect(() => {
    api('/api/admin/media/pending').then(setPending).catch(() => {});
    if (isNew) return;
    api(`/api/admin/blogs/${id}`)
      .then((p) => { setPost(p); setSchemaText(p.schemas?.length ? JSON.stringify(p.schemas, null, 2) : ''); })
      .catch((e) => { toast(e.message, 'error'); navigate('/blogs'); });
  }, [id, isNew, navigate, toast]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined;
    const h = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const set = (k, v) => { setPost((p) => ({ ...p, [k]: v })); setDirty(true); };

  // Images inside the article that are not on the website yet are shown from the API.
  const toPreview = useCallback((html) => html.replace(/src="(\/images\/[^"]+)"/g, (m, p) => {
    if (!pending[p]) return m;
    const url = mediaUrl(pending[p]);
    previewToPath.current[url] = p;
    return `src="${url}"`;
  }), [pending]);
  const fromPreview = useCallback((html) => html.replace(/src="([^"]+)"/g, (m, u) => {
    const clean = u.replace(/&amp;/g, '&');
    return previewToPath.current[clean] ? `src="${previewToPath.current[clean]}"` : m;
  }), []);

  const uploadContentImage = async (file) => {
    const form = new FormData();
    form.append('image', file);
    form.append('slug', post.slug || 'blog');
    try {
      const res = await api('/api/admin/media/content-image', { method: 'POST', form });
      const url = mediaUrl(res.preview);
      previewToPath.current[url] = res.path;
      return { preview: url, alt: post.title };
    } catch (e) { toast(e.message, 'error'); throw e; }
  };

  const uploadCover = async (kind, file) => {
    if (!post.slug) { toast('Set the page URL first, so the image gets a matching file name', 'error'); return; }
    const form = new FormData();
    form.append('image', file);
    form.append('slug', post.slug);
    form.append('kind', kind);
    try {
      const res = await api('/api/admin/media/blog-image', { method: 'POST', form });
      setPending((p) => ({ ...p, [res.path]: res.preview }));
      set(kind === 'banner' ? 'innerImage' : 'image', res.path);
      toast('Image uploaded');
    } catch (e) { toast(e.message, 'error'); }
  };

  const canonical = post?.canonical || (post?.slug ? `${SITE}/blog/${post.slug}/` : '');
  const schemaError = useMemo(() => {
    if (!schemaText.trim()) return '';
    try {
      const v = JSON.parse(schemaText);
      const list = Array.isArray(v) ? v : [v];
      return list.every((x) => x && typeof x === 'object' && !Array.isArray(x)) ? '' : 'Each schema must be a JSON object';
    } catch (e) { return `Not valid JSON: ${e.message}`; }
  }, [schemaText]);

  const addBreadcrumb = () => {
    const crumb = {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList', '@id': canonical,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog/` },
        { '@type': 'ListItem', position: 3, name: post.title, item: canonical },
      ],
    };
    let list;
    try { const v = schemaText.trim() ? JSON.parse(schemaText) : []; list = Array.isArray(v) ? v : [v]; } catch { toast('Fix the schema JSON first', 'error'); return; }
    list = [crumb, ...list.filter((s) => s['@type'] !== 'BreadcrumbList')];
    setSchemaText(JSON.stringify(list, null, 2));
    setDirty(true);
  };

  const save = async (status) => {
    if (schemaError) { toast('Fix the schema before saving', 'error'); return; }
    setBusy(true);
    try {
      const body = { ...post, status, canonical, schemas: schemaText.trim() ? schemaText : [] };
      const saved = isNew
        ? await api('/api/admin/blogs', { method: 'POST', body })
        : await api(`/api/admin/blogs/${id}`, { method: 'PUT', body });
      setPost(saved);
      setDirty(false);
      toast(status === 'published' ? 'Saved. Publish to website to make it live.' : 'Draft saved');
      refresh();
      if (isNew) navigate(`/blogs/${saved._id}`, { replace: true });
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    try {
      await api(`/api/admin/blogs/${id}`, { method: 'DELETE' });
      toast('Blog deleted. Publish to remove it from the website.');
      refresh();
      navigate('/blogs');
    } catch (e) { toast(e.message, 'error'); }
  };

  if (!post) return <Loading />;
  const isLinkCard = Boolean(post.link);
  const metaTitle = post.metaTitle || '';
  const googleTitle = metaTitle || `${post.title} | Tesco Structures`;

  return (
    <>
      <header className="page-head">
        <div>
          <Link to="/blogs" className="back"><ArrowLeft size={15} aria-hidden="true" /> All blogs</Link>
          <h1>{isNew ? 'New blog' : 'Edit blog'} {!isNew && <Pill value={post.status}>{post.status === 'published' ? 'Published' : 'Draft'}</Pill>}</h1>
        </div>
        <div className="page-actions">
          {!isNew && post.status === 'published' && post.slug && (
            <a className="btn" href={`${SITE}/blog/${post.slug}/`} target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden="true" /> View live</a>
          )}
          <button type="button" className="btn" onClick={() => save('draft')} disabled={busy}>{post.status === 'published' ? 'Move to drafts' : 'Save draft'}</button>
          <button type="button" className="btn btn-primary" onClick={() => save('published')} disabled={busy || Boolean(schemaError)}>{post.status === 'published' ? 'Save changes' : 'Save as published'}</button>
        </div>
      </header>

      <div className="editor-layout">
        <div className="editor-main">
          <section className="card form">
            <label className="field"><span>Blog title (H1)</span>
              <input className="input-lg" value={post.title} onChange={(e) => { set('title', e.target.value); if (!slugTouched) set('slug', slugify(e.target.value)); }} placeholder="e.g. Tensile Car Parking Shed in Chennai" />
            </label>
            {!isLinkCard && (
              <div className="form-row">
                <label className="field grow-2"><span>Page URL</span>
                  <div className="affix">
                    <span>/blog/</span>
                    <input value={post.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')); }} aria-label="Page URL" />
                    <span>/</span>
                  </div>
                  {!isNew && post.publishedSlug && post.slug !== post.publishedSlug && <small className="hint hint--warn">The old address will redirect to the new one automatically.</small>}
                </label>
                <label className="field"><span>Category</span>
                  <select value={post.category} onChange={(e) => set('category', e.target.value)}>
                    {[...new Set([...CATEGORIES, post.category])].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
              </div>
            )}
            <label className="field"><span>Card summary <small className="muted">(shown on the /blog listing)</small></span>
              <textarea rows={2} value={post.desc} onChange={(e) => set('desc', e.target.value)} maxLength={400} />
            </label>
            {isLinkCard ? (
              <p className="alert alert-warn">This is a listing card that links to {post.link} instead of an article page.</p>
            ) : (
              <div className="field">
                <span>Article</span>
                <RichEditor value={post.html} onChange={(v) => set('html', v)} toPreview={toPreview} fromPreview={fromPreview} onUploadImage={uploadContentImage} />
              </div>
            )}
          </section>

          {!isLinkCard && (
            <section className="card form">
              <h2>SEO settings</h2>
              <label className="field">
                <span className="field-top">Meta title <Counter value={metaTitle} max={60} /></span>
                <input value={metaTitle} onChange={(e) => set('metaTitle', e.target.value)} placeholder={`${post.title || 'Blog title'} | Tesco Structures`} />
              </label>
              <label className="field">
                <span className="field-top">Meta description <Counter value={post.metaDescription} max={160} /></span>
                <textarea rows={3} value={post.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} placeholder="One or two sentences Google shows under the title" />
              </label>
              <label className="field"><span>Canonical URL</span>
                <input value={canonical} onChange={(e) => set('canonical', e.target.value)} />
              </label>
              <div className="field">
                <span className="field-top">Schema (JSON-LD)
                  <button type="button" className="btn btn-sm" onClick={addBreadcrumb} disabled={!post.slug || !post.title}><Wand2 size={14} aria-hidden="true" /> Add breadcrumb schema</button>
                </span>
                <textarea className={`code ${schemaError ? 'is-invalid' : ''}`} rows={8} value={schemaText} onChange={(e) => { setSchemaText(e.target.value); setDirty(true); }}
                  placeholder={'[\n  { "@context": "https://schema.org", "@type": "FAQPage", … }\n]'} spellCheck={false} aria-invalid={Boolean(schemaError)} />
                {schemaError ? <small className="hint hint--error">{schemaError}</small> : <small className="hint">Paste the JSON-LD objects without the &lt;script&gt; tags. Several schemas go in a [ … ] list.</small>}
              </div>
              <div className="serp">
                <span className="serp-label">Google preview</span>
                <span className="serp-url">tescostructures.com › blog › {post.slug || '…'}</span>
                <span className="serp-title">{googleTitle}</span>
                <span className="serp-desc">{post.metaDescription || post.desc || 'Your meta description will appear here.'}</span>
              </div>
            </section>
          )}
        </div>

        <aside className="editor-side">
          <section className="card form">
            <h2>Details</h2>
            <label className="field"><span>Date shown on the blog</span><input value={post.date} onChange={(e) => set('date', e.target.value)} placeholder="December 18, 2026" /></label>
            <p className="muted small">Author: Tesco Structures Team</p>
            {dirty && <p className="hint hint--warn">You have unsaved changes.</p>}
          </section>
          {!isLinkCard && (
            <section className="card form">
              <h2>Images</h2>
              <ImageSlot label="Blog card image" note="Shown on the /blog listing. Landscape, about 1200 px wide." src={post.image && (pending[post.image] ? mediaUrl(pending[post.image]) : post.image)} ratio="16 / 10" onFile={(f) => uploadCover('card', f)} />
              <ImageSlot label="Header background image" note="Shown behind the title on the article page." src={post.innerImage && (pending[post.innerImage] ? mediaUrl(pending[post.innerImage]) : post.innerImage)} ratio="16 / 7" onFile={(f) => uploadCover('banner', f)} onClear={post.innerImage ? () => set('innerImage', '') : null} />
              <p className="muted small">Images are resized and converted to WebP automatically.</p>
            </section>
          )}
          {!isNew && (
            <button type="button" className="btn btn-ghost-danger" onClick={() => setConfirm(true)}><Trash2 size={16} aria-hidden="true" /> Delete blog</button>
          )}
        </aside>
      </div>
      {confirm && <Confirm title="Delete this blog?" message={`“${post.title}” will be removed from the website when you publish. Consider adding a redirect from its URL to a related page.`} onConfirm={remove} onClose={() => setConfirm(false)} />}
    </>
  );
}

function ImageSlot({ label, note, src, ratio, onFile, onClear }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const take = (f) => f && onFile(f);
  return (
    <div className="field">
      <span className="field-top">{label}{onClear && <button type="button" className="link-btn" onClick={onClear}>Remove</button>}</span>
      <button type="button" className={`dropzone ${over ? 'is-over' : ''} ${src ? 'has-image' : ''}`} style={{ aspectRatio: ratio }}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files?.[0]); }}>
        {src ? <img src={src} alt="" /> : <span><Upload size={22} aria-hidden="true" /><br />Drop an image or click to upload</span>}
        {src && <span className="dropzone-change">Change image</span>}
      </button>
      <small className="hint">{note}</small>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
  );
}
