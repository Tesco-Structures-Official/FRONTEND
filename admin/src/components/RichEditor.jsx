// Article editor: formats text the same way as the existing blog articles
// (headings, paragraphs, lists, green internal links, images) and can switch
// to plain HTML for anything special.
// The toolbar handlers below use refs only when clicked, never while rendering.
/* eslint-disable react-hooks/refs */
import { useEffect, useRef, useState } from 'react';
import { Bold, Italic, List, ListOrdered, Link2, Unlink, ImagePlus, Undo2, Redo2, RemoveFormatting, Code2 } from 'lucide-react';
import Modal from './Modal';

const LINK_STYLE = 'color:var(--primary-green);font-weight:700';
const ALLOWED = new Set(['P', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'I', 'A', 'BR', 'IMG', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'BLOCKQUOTE']);

// Cleans pasted content (Word, Google Docs, websites) down to plain structure.
// eslint-disable-next-line react-refresh/only-export-components
export function cleanHtml(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.COMMENT_NODE) { child.remove(); continue; }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      walk(child);
      let tag = child.tagName;
      if (tag === 'H1') tag = 'H2';
      if (tag === 'DIV' || tag === 'SECTION' || tag === 'ARTICLE') tag = 'P';
      if (!ALLOWED.has(tag)) { child.replaceWith(...child.childNodes); continue; }
      const el = tag === child.tagName ? child : Object.assign(doc.createElement(tag), {});
      if (el !== child) { el.append(...child.childNodes); child.replaceWith(el); }
      for (const attr of [...el.attributes]) {
        const keep = (tag === 'A' && attr.name === 'href') || (tag === 'IMG' && (attr.name === 'src' || attr.name === 'alt')) || (tag === 'A' && attr.name === 'style' && attr.value.includes('--primary-green'));
        if (!keep) el.removeAttribute(attr.name);
      }
      if (tag === 'A' && el.getAttribute('href')?.startsWith('/')) el.setAttribute('style', LINK_STYLE);
    }
  };
  walk(doc.body.firstChild);
  return doc.body.firstChild.innerHTML.replace(/<p>\s*<\/p>/g, '');
}

export default function RichEditor({ value, onChange, toPreview, fromPreview, onUploadImage }) {
  const ref = useRef(null);
  const last = useRef(null);
  const [mode, setMode] = useState('visual');
  const [linkBox, setLinkBox] = useState(null);
  const savedRange = useRef(null);
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  // Load outside changes into the editable area without moving the cursor on every keystroke.
  useEffect(() => {
    if (mode !== 'visual' || !ref.current) return;
    if (value !== last.current) {
      ref.current.innerHTML = toPreview(value || '');
      last.current = value;
    }
  }, [value, mode, toPreview]);

  const emit = () => {
    const html = fromPreview(ref.current.innerHTML)
      .replace(/<p><br><\/p>/g, '')
      .replace(/ style="[^"]*"/g, (m) => (m.includes('--primary-green') ? m : ''));
    last.current = html;
    onChange(html);
  };

  const exec = (cmd, arg) => {
    ref.current.focus();
    document.execCommand(cmd, false, arg);
    emit();
  };
  const block = (tag) => exec('formatBlock', tag);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel.rangeCount && ref.current.contains(sel.anchorNode)) savedRange.current = sel.getRangeAt(0).cloneRange();
  };
  const restoreSelection = () => {
    ref.current.focus();
    if (savedRange.current) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };

  const openLink = () => {
    saveSelection();
    const text = savedRange.current?.toString() || '';
    setLinkBox({ href: '', text });
  };
  const insertLink = (e) => {
    e.preventDefault();
    const href = linkBox.href.trim();
    if (!href) return;
    restoreSelection();
    const text = linkBox.text.trim() || href;
    const safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const style = href.startsWith('/') || href.includes('tescostructures.com') ? ` style="${LINK_STYLE}"` : '';
    document.execCommand('insertHTML', false, `<a href="${safe(href)}"${style}>${safe(text)}</a>`);
    setLinkBox(null);
    emit();
  };

  const pickImage = () => { saveSelection(); fileRef.current?.click(); };
  const onImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const { preview, alt } = await onUploadImage(file);
      restoreSelection();
      document.execCommand('insertHTML', false, `<img src="${preview}" alt="${alt.replace(/"/g, '&quot;')}">`);
      emit();
    } finally {
      setUploading(false);
    }
  };

  const onPaste = (e) => {
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    e.preventDefault();
    if (html) document.execCommand('insertHTML', false, cleanHtml(html));
    else document.execCommand('insertHTML', false, text.split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')}</p>`).join(''));
    emit();
  };

  const tools = [
    { label: 'Paragraph', text: 'P', run: () => block('P') },
    { label: 'Heading 2', text: 'H2', run: () => block('H2') },
    { label: 'Heading 3', text: 'H3', run: () => block('H3') },
    { label: 'Bold', icon: Bold, run: () => exec('bold') },
    { label: 'Italic', icon: Italic, run: () => exec('italic') },
    { label: 'Bulleted list', icon: List, run: () => exec('insertUnorderedList') },
    { label: 'Numbered list', icon: ListOrdered, run: () => exec('insertOrderedList') },
    { label: 'Add link', icon: Link2, run: openLink },
    { label: 'Remove link', icon: Unlink, run: () => exec('unlink') },
    { label: 'Insert image', icon: ImagePlus, run: pickImage },
    { label: 'Clear formatting', icon: RemoveFormatting, run: () => exec('removeFormat') },
    { label: 'Undo', icon: Undo2, run: () => exec('undo') },
    { label: 'Redo', icon: Redo2, run: () => exec('redo') },
  ];

  return (
    <div className="editor">
      <div className="editor-bar" role="toolbar" aria-label="Formatting">
        {mode === 'visual' && tools.map((t) => (
          <button key={t.label} type="button" className="tool" title={t.label} aria-label={t.label}
            onMouseDown={(e) => e.preventDefault()} onClick={() => t.run()}>
            {t.icon ? <t.icon size={16} aria-hidden="true" /> : t.text}
          </button>
        ))}
        {uploading && <span className="muted editor-note"><span className="spinner spinner--sm" aria-hidden="true" /> Uploading image…</span>}
        <button type="button" className={`tool tool-wide ${mode === 'html' ? 'is-on' : ''}`} onClick={() => { setMode(mode === 'html' ? 'visual' : 'html'); last.current = null; }} aria-pressed={mode === 'html'}>
          <Code2 size={16} aria-hidden="true" /> HTML
        </button>
      </div>
      {mode === 'visual' ? (
        <div ref={ref} className="editor-area blog-body" contentEditable suppressContentEditableWarning
          onInput={emit} onBlur={emit} onPaste={onPaste} role="textbox" aria-multiline="true" aria-label="Article text" />
      ) : (
        <textarea className="editor-html" value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} aria-label="Article HTML" />
      )}
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onImage} />
      {linkBox && (
        <Modal title="Add link" onClose={() => setLinkBox(null)} width={480}>
          <form className="form" onSubmit={insertLink}>
            <label className="field"><span>Link address</span>
              <input value={linkBox.href} onChange={(e) => setLinkBox({ ...linkBox, href: e.target.value })} placeholder="/tensile-roofing-chennai/  or  https://…" required />
              <small className="hint">Links to your own pages start with / and show in green bold, like the other articles.</small>
            </label>
            <label className="field"><span>Link text</span><input value={linkBox.text} onChange={(e) => setLinkBox({ ...linkBox, text: e.target.value })} /></label>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setLinkBox(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Add link</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
