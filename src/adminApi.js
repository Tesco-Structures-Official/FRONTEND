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
