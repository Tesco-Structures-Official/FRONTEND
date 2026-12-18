import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, ExternalLink, Check, X } from 'lucide-react';
import { PageHeader, Loading, Empty, Pill, Tabs, useLoad } from '../components/ui';

const SITE = 'https://www.tescostructures.com';

export default function Blogs() {
  const { data } = useLoad('/api/admin/blogs');
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');

  const items = useMemo(() => {
    if (!data) return [];
    const text = q.trim().toLowerCase();
    return data.items.filter((b) => (cat === 'all' || (cat === 'draft' ? b.status === 'draft' : b.category === cat))
      && (!text || `${b.title} ${b.slug} ${b.category}`.toLowerCase().includes(text)));
  }, [data, cat, q]);

  if (!data) return <Loading />;
  const count = (c) => data.items.filter((b) => b.category === c).length;
  const cats = [...new Set(data.items.map((b) => b.category))];
  const tabs = [
    { value: 'all', label: 'All', count: data.items.length },
    ...cats.filter((c) => count(c) > 1).map((c) => ({ value: c, label: c, count: count(c) })),
    ...(data.items.some((b) => b.status === 'draft') ? [{ value: 'draft', label: 'Drafts', count: data.items.filter((b) => b.status === 'draft').length }] : []),
  ];

  return (
    <>
      <PageHeader title="Blogs" subtitle="Articles on tescostructures.com/blog. Each one goes live with its SEO tags, schema and sitemap entry when you publish.">
        <Link to="/blogs/new" className="btn btn-primary"><Plus size={17} aria-hidden="true" /> New blog</Link>
      </PageHeader>
      <div className="toolbar">
        <Tabs items={tabs} value={cat} onChange={setCat} label="Filter by category" />
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or URL" aria-label="Search blogs" />
        </label>
      </div>
      <section className="card card--flush">
        {items.length === 0 ? <Empty title="No blogs match" /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr>
                <th scope="col" style={{ width: '40%' }}>Title &amp; URL</th>
                <th scope="col" style={{ width: '15%' }}>Category</th>
                <th scope="col" style={{ width: '22%' }}>SEO</th>
                <th scope="col" style={{ width: '10%' }}>Status</th>
                <th scope="col" style={{ width: '13%' }}><span className="sr-only">Actions</span></th>
              </tr></thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b._id}>
                    <th scope="row">
                      <Link to={`/blogs/${b._id}`} className="row-link">{b.title}</Link>
                      <small>{b.slug ? `/blog/${b.slug}/` : 'Listing card only (no article page)'} · {b.date}</small>
                    </th>
                    <td>{b.category}</td>
                    <td>{b.slug ? <SeoChecks b={b} /> : <span className="muted">—</span>}</td>
                    <td><Pill value={b.status}>{b.status === 'published' ? 'Published' : 'Draft'}</Pill></td>
                    <td>
                      <div className="row-actions">
                        <Link to={`/blogs/${b._id}`} className="btn btn-sm btn-dark">Edit</Link>
                        {b.slug && b.status === 'published' && (
                          <a href={`${SITE}/blog/${b.slug}/`} target="_blank" rel="noreferrer" className="btn btn-sm" aria-label={`View ${b.title} on the website`}><ExternalLink size={14} aria-hidden="true" /></a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function SeoChecks({ b }) {
  const checks = [['Title', b.metaTitle], ['Description', b.metaDescription], ['Canonical', b.canonical], ['Schema', b.schemaCount]];
  return (
    <span className="checks">
      {checks.map(([label, ok]) => (
        <span key={label} className={ok ? 'check-ok' : 'check-miss'}>{ok ? <Check size={13} aria-hidden="true" /> : <X size={13} aria-hidden="true" />}{label}</span>
      ))}
    </span>
  );
}
