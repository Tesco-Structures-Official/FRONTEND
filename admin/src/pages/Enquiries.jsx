import Inbox from '../components/Inbox';
import { PageHeader } from '../components/ui';
import { timeAgo, SERVICE_LABELS } from '../format';

const SERVICES = Object.entries(SERVICE_LABELS).map(([value, label]) => ({ value, label }));

export default function Enquiries() {
  return (
    <>
      <PageHeader title="Enquiries" subtitle="Every Contact and Site Estimate form sent from the website. Emails still go to your inbox as before." />
      <Inbox
        kind="enquiries"
        label="Enquiry"
        emptyText="When someone sends the Contact or Site Estimate form on the website, it appears here."
        filters={[
          { key: 'service', label: 'Service', options: SERVICES },
          { key: 'source', label: 'Form', options: [{ value: 'contact', label: 'Contact page' }, { value: 'estimate', label: 'Site estimate' }] },
        ]}
        columns={[
          { label: 'Client', width: '22%', get: (e) => e.name, sub: (e) => [e.phone, e.email].filter(Boolean).join(' · ') },
          { label: 'Service', width: '12%', get: (e) => SERVICE_LABELS[e.service] || e.serviceLabel || '—' },
          { label: 'Message', width: '34%', get: (e) => <span className="clamp">{e.message || '—'}</span> },
          { label: 'Location', width: '12%', get: (e) => e.location || '—' },
          { label: 'Received', width: '10%', className: 'muted nowrap', get: (e) => timeAgo(e.createdAt) },
        ]}
        details={[
          { label: 'Phone', get: (e) => e.phone },
          { label: 'Email', get: (e) => e.email },
          { label: 'Service', get: (e) => e.serviceLabel },
          { label: 'Location', get: (e) => e.location },
          { label: 'Message', get: (e) => e.message, long: true },
          { label: 'Form', get: (e) => (e.source === 'estimate' ? 'Site estimate' : 'Contact page') + (e.page ? ` on ${e.page}` : '') },
        ]}
      />
    </>
  );
}
