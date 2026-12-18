// Keeps a copy of each website form submission in the admin panel
// (tescostructures.com/admin). Emails still go out through Web3Forms as before;
// this runs only after a successful send and never shows anything to the visitor.
//
// Set VITE_ADMIN_API_URL (e.g. https://tesco-admin-api.onrender.com) in Vercel's
// Environment Variables to use another address. Live builds default to the Render API.
const API = (import.meta.env.VITE_ADMIN_API_URL || (import.meta.env.PROD ? 'https://backend-2p7h.onrender.com' : '')).replace(/\/+$/, '');

export function saveToAdmin(kind, entry) {
  if (!API || typeof window === 'undefined') return;
  // eslint-disable-next-line no-unused-vars
  const { access_key, subject, from_name, ...fields } = entry || {};
  try {
    fetch(`${API}/api/public/${kind}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, page: window.location.pathname }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // never let this affect the visitor
  }
}

// Sends a Careers application, with the resume file if one was chosen, to the
// admin panel. Resolves true when it was saved. Waits up to 60 s, because the
// API may need a moment to wake up.
export async function saveApplication(form) {
  if (!API || typeof window === 'undefined') return false;
  const data = new FormData(form);
  for (const k of ['access_key', 'subject', 'from_name', 'botcheck']) data.delete(k);
  const file = data.get('resume');
  if (!(file instanceof File) || !file.size) data.delete('resume');
  data.append('page', window.location.pathname);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60000);
  try {
    const res = await fetch(`${API}/api/public/application`, { method: 'POST', body: data, signal: ctrl.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
