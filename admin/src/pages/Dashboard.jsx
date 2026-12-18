import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Inbox, Briefcase, FileText, Images, PenSquare, ImagePlus, UserPlus, Search,
  ArrowRight, ExternalLink, CheckCircle2, AlertCircle, Clock,
} from 'lucide-react';
import { Loading, Pill, Empty, useLoad } from '../components/ui';
import { useApp } from '../context';
import { timeAgo, SERVICE_LABELS } from '../format';

const DAYS = 14;
const dayKey = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

function greeting() {
  const h = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const { publish } = useApp();
  const { data: d } = useLoad('/api/admin/dashboard');
  const { data: enq } = useLoad('/api/admin/enquiries');
  const { data: blogs } = useLoad('/api/admin/blogs');
  const [now] = useState(() => Date.now());

  // Enquiries per day for the last 14 days, and by service.
  const series = useMemo(() => {
    const items = enq?.items || [];
    const counts = {};
    for (const e of items) counts[dayKey(e.createdAt)] = (counts[dayKey(e.createdAt)] || 0) + 1;
    const days = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      const date = new Date(now - i * 86400000);
      days.push({ key: dayKey(date), date, count: counts[dayKey(date)] || 0 });
    }
    const services = Object.entries(SERVICE_LABELS).map(([k, label]) => ({ label, count: items.filter((e) => e.service === k).length }));
    return { days, total: days.reduce((s, x) => s + x.count, 0), services, all: items.length };
  }, [enq, now]);

  if (!d) return <Loading />;

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const kpis = [
    { label: 'New enquiries', value: d.enquiries.new, note: `${d.enquiries.last30} received in the last 30 days`, to: '/enquiries', icon: Inbox, tone: 'green' },
    { label: 'Job applications', value: d.applications.new, note: `${d.applications.total} total · ${d.jobs.open} open roles`, to: '/careers', icon: Briefcase, tone: 'slate' },
    { label: 'Published blogs', value: d.blogs.published, note: d.blogs.drafts ? `${d.blogs.drafts} draft${d.blogs.drafts === 1 ? '' : 's'} waiting` : 'No drafts waiting', to: '/blogs', icon: FileText, tone: 'amber' },
    { label: 'Gallery photos', value: d.gallery.visible, note: d.gallery.total > d.gallery.visible ? `${d.gallery.total - d.gallery.visible} hidden` : 'All shown on /gallery/', to: '/gallery', icon: Images, tone: 'teal' },
  ];
  const health = [
    { label: 'Pages with SEO tags', done: d.seo.pagesComplete, total: d.seo.pagesTotal, to: '/seo' },
    { label: 'Blogs with SEO tags', done: d.seo.blogsComplete, total: d.seo.blogsTotal, to: '/blogs' },
  ];
  const recentBlogs = (blogs?.items || []).filter((b) => b.slug).slice(0, 4);

  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <p className="dash-date">{today}</p>
          <h1>{greeting()}, Admin</h1>
          <p className="muted">Here's what's happening on tescostructures.com.</p>
        </div>
        <div className="page-actions">
          <a className="btn" href="https://www.tescostructures.com/" target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden="true" /> View website</a>
          <Link to="/blogs/new" className="btn btn-dark"><PenSquare size={16} aria-hidden="true" /> New blog</Link>
        </div>
      </header>

      <section className="kpis" aria-label="Overview">
        {kpis.map(({ label, value, note, to, icon: Icon, tone }) => (
          <Link key={label} to={to} className="kpi">
            <span className={`kpi-icon kpi-icon--${tone}`}><Icon size={20} aria-hidden="true" /></span>
            <span className="kpi-body">
              <span className="kpi-label">{label}</span>
              <span className="kpi-value">{value}</span>
              <span className="kpi-note">{note}</span>
            </span>
            <ArrowRight size={16} className="kpi-go" aria-hidden="true" />
          </Link>
        ))}
      </section>

      <div className="dash-grid">
        <section className="card dash-chart">
          <div className="dash-card-head">
            <div>
              <h2>Enquiries</h2>
              <p className="muted small">Last {DAYS} days · Contact and Site Estimate forms</p>
            </div>
            <div className="dash-total"><strong>{series.total}</strong><span>in {DAYS} days</span></div>
          </div>
          {enq ? <EnquiryChart days={series.days} /> : <Loading />}
          <div className="svc">
            <h3 className="svc-title">By service <span className="muted">· all time</span></h3>
            {series.all === 0 ? <p className="muted small">No enquiries yet. They appear here once visitors use the website forms.</p> : (
              <ul className="svc-list">
                {series.services.map((s) => (
                  <li key={s.label}>
                    <span className="svc-name">{s.label}</span>
                    <span className="svc-track"><span className="svc-fill" style={{ width: `${series.all ? (s.count / series.all) * 100 : 0}%` }} /></span>
                    <span className="svc-num">{s.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <div className="dash-side">
          <section className="card status-card">
            <div className="dash-card-head"><h2>Website status</h2></div>
            <div className={`status-line ${publish?.hasChanges ? 'is-warn' : 'is-ok'}`}>
              {publish?.hasChanges ? <AlertCircle size={20} aria-hidden="true" /> : <CheckCircle2 size={20} aria-hidden="true" />}
              <div>
                <strong>{publish?.hasChanges ? `${publish.pending.length || publish.pendingImages} unpublished change${(publish.pending.length || publish.pendingImages) === 1 ? '' : 's'}` : 'Website is up to date'}</strong>
                <span className="muted small"><Clock size={13} aria-hidden="true" /> {publish?.lastPublishedAt ? `Last published ${timeAgo(publish.lastPublishedAt)}` : 'Not published from the admin panel yet'}</span>
              </div>
            </div>
            <div className="meters">
              {health.map((h) => {
                const pct = h.total ? Math.round((h.done / h.total) * 100) : 100;
                return (
                  <Link key={h.label} to={h.to} className="meter">
                    <span className="meter-top"><span>{h.label}</span><strong className={pct < 100 ? 'warn' : ''}>{h.done} / {h.total}</strong></span>
                    <span className="meter-track" role="img" aria-label={`${h.label}: ${h.done} of ${h.total}`}><span className={`meter-fill ${pct < 100 ? 'is-warn' : ''}`} style={{ width: `${pct}%` }} /></span>
                  </Link>
                );
              })}
              <Link to="/seo" className="meter meter--row"><span>Active 301 redirects</span><strong>{d.seo.redirects}</strong></Link>
            </div>
          </section>

          <section className="card">
            <div className="dash-card-head"><h2>Quick actions</h2></div>
            <div className="actions-grid">
              <Link to="/blogs/new" className="action"><PenSquare size={20} aria-hidden="true" /><span>Write a blog</span></Link>
              <Link to="/gallery" className="action"><ImagePlus size={20} aria-hidden="true" /><span>Upload photos</span></Link>
              <Link to="/careers?tab=jobs" className="action"><UserPlus size={20} aria-hidden="true" /><span>Add a job</span></Link>
              <Link to="/seo" className="action"><Search size={20} aria-hidden="true" /><span>Edit page SEO</span></Link>
            </div>
          </section>
        </div>
      </div>

      <div className="dash-grid">
        <section className="card card--flush">
          <div className="card-head">
            <h2>Latest enquiries</h2>
            <Link to="/enquiries" className="link">View all <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          {d.recentEnquiries.length === 0 ? (
            <Empty title="No enquiries yet">New enquiries from the Contact and Site Estimate forms will appear here.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">Client</th><th scope="col">Service</th><th scope="col">Location</th><th scope="col">Received</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {d.recentEnquiries.map((e) => (
                    <tr key={e._id}>
                      <th scope="row"><Link to={`/enquiries?open=${e._id}`} className="row-link">{e.name}</Link><small>{e.phone || e.email}</small></th>
                      <td>{SERVICE_LABELS[e.service] || e.serviceLabel || '—'}</td>
                      <td>{e.location || '—'}</td>
                      <td className="muted nowrap">{timeAgo(e.createdAt)}</td>
                      <td><Pill value={e.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card card--flush dash-side">
          <div className="card-head">
            <h2>Recent blogs</h2>
            <Link to="/blogs" className="link">All blogs <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          {!blogs ? <Loading /> : (
            <ul className="mini-list">
              {recentBlogs.map((b) => (
                <li key={b._id}>
                  <Link to={`/blogs/${b._id}`} className="mini-item">
                    <span className="mini-icon"><FileText size={16} aria-hidden="true" /></span>
                    <span className="mini-text"><strong>{b.title}</strong><small>{b.category} · {b.date}</small></span>
                    <Pill value={b.status}>{b.status === 'published' ? 'Live' : 'Draft'}</Pill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mini-foot">
            <Link to="/blogs/new" className="btn btn-sm"><PenSquare size={15} aria-hidden="true" /> Write a new blog</Link>
          </div>
        </section>
      </div>
    </div>
  );
}

// Daily enquiry columns with a hover tooltip; values are also in a hidden table.
function EnquiryChart({ days }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(4, ...days.map((x) => x.count));
  const ticks = [0, Math.ceil(max / 2), max];
  const fmt = (date) => date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
  return (
    <div className="chart">
      <div className="chart-plot" onMouseLeave={() => setHover(null)}>
        <div className="chart-grid" aria-hidden="true">
          {[...ticks].reverse().map((t) => <span key={t}><em>{t}</em></span>)}
        </div>
        <div className="chart-bars" role="img" aria-label={`Enquiries per day for the last ${days.length} days: ${days.map((x) => `${fmt(x.date)} ${x.count}`).join(', ')}`}>
          {days.map((x, i) => (
            <div key={x.key} className={`chart-col ${hover === i ? 'is-hover' : ''}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}>
              <span className="chart-bar" style={{ height: `${(x.count / max) * 100}%` }} />
              {hover === i && (
                <span className="chart-tip" role="tooltip"><strong>{x.count} enquir{x.count === 1 ? 'y' : 'ies'}</strong>{x.date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })}</span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="chart-x" aria-hidden="true">
        {days.map((x, i) => <span key={x.key}>{i % 2 === 0 || i === days.length - 1 ? fmt(x.date) : ''}</span>)}
      </div>
      <table className="sr-only">
        <caption>Enquiries per day</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Enquiries</th></tr></thead>
        <tbody>{days.map((x) => <tr key={x.key}><td>{fmt(x.date)}</td><td>{x.count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
