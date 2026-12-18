import { Link } from 'react-router-dom';
import { PenSquare, ImagePlus, Briefcase, ArrowRight } from 'lucide-react';
import { PageHeader, Loading, Pill, Empty, useLoad } from '../components/ui';
import { timeAgo, SERVICE_LABELS } from '../format';

export default function Dashboard() {
  const { data: d } = useLoad('/api/admin/dashboard');
  if (!d) return <Loading />;

  const stats = [
    { label: 'New enquiries', value: d.enquiries.new, note: `${d.enquiries.last30} in the last 30 days`, to: '/enquiries' },
    { label: 'New job applications', value: d.applications.new, note: `${d.jobs.open} openings on the website`, to: '/careers' },
    { label: 'Published blogs', value: d.blogs.published, note: d.blogs.drafts ? `${d.blogs.drafts} draft${d.blogs.drafts === 1 ? '' : 's'}` : 'No drafts', to: '/blogs' },
    { label: 'Gallery photos', value: d.gallery.visible, note: 'Shown on /gallery/', to: '/gallery' },
  ];

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Everything on tescostructures.com, in one place." />
      <section className="stats" aria-label="Overview">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="stat">
            <span className="stat-label">{s.label}</span>
            <span className="stat-value">{s.value}</span>
            <span className="stat-note">{s.note}</span>
          </Link>
        ))}
      </section>

      <div className="split">
        <section className="card card--flush split-main">
          <div className="card-head">
            <h2>Latest enquiries</h2>
            <Link to="/enquiries" className="link">See all</Link>
          </div>
          {d.recentEnquiries.length === 0 ? (
            <Empty title="No enquiries yet">New enquiries from the Contact and Estimate forms will appear here.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">Name</th><th scope="col">Service</th><th scope="col">Location</th><th scope="col">Received</th><th scope="col">Status</th></tr></thead>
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

        <div className="split-side">
          <section className="card">
            <h2>Quick actions</h2>
            <div className="quick">
              <Link to="/blogs/new" className="btn btn-primary btn-block"><PenSquare size={17} aria-hidden="true" /> Write a new blog</Link>
              <Link to="/gallery" className="btn btn-block"><ImagePlus size={17} aria-hidden="true" /> Upload gallery photos</Link>
              <Link to="/careers?tab=jobs" className="btn btn-block"><Briefcase size={17} aria-hidden="true" /> Add a job opening</Link>
            </div>
          </section>
          <section className="card card--dark">
            <h2>Website health</h2>
            <dl className="health">
              <div><dt>Pages with SEO tags</dt><dd className={d.seo.pagesComplete < d.seo.pagesTotal ? 'warn' : 'ok'}>{d.seo.pagesComplete} / {d.seo.pagesTotal}</dd></div>
              <div><dt>Blogs with SEO tags</dt><dd className={d.seo.blogsComplete < d.seo.blogsTotal ? 'warn' : 'ok'}>{d.seo.blogsComplete} / {d.seo.blogsTotal}</dd></div>
              <div><dt>Active 301 redirects</dt><dd>{d.seo.redirects}</dd></div>
            </dl>
            <Link to="/seo" className="link link--light">Open SEO &amp; redirects <ArrowRight size={15} aria-hidden="true" /></Link>
          </section>
        </div>
      </div>
    </>
  );
}
