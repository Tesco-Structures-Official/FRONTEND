// Talks to the admin API (Backend folder, hosted on Render).
// VITE_ADMIN_API_URL (Vercel Environment Variables / .env) overrides the address;
// without it, live builds use the Render API below.
const LIVE_API = 'https://backend-2p7h.onrender.com';
export const API_URL = (import.meta.env.VITE_ADMIN_API_URL || (import.meta.env.PROD ? LIVE_API : 'http://localhost:5000')).replace(/\/+$/, '');

const TOKEN_KEY = 'tesco_admin_token';

const store = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
  } catch {
    return null;
  }
};

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token, remember) {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (token) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    /* private mode: stay signed in for this tab only */
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body, form, raw } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers,
      body: form || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. The API may be waking up — try again in a few seconds.');
  }
  if (res.status === 401 && path !== '/api/auth/login') {
    store()?.removeItem(TOKEN_KEY);
    onUnauthorized();
  }
  if (raw && res.ok) return res;
  const type = res.headers.get('content-type') || '';
  const data = type.includes('application/json') ? await res.json() : null;
  if (!res.ok) throw new ApiError(res.status, data?.error || `Request failed (${res.status})`);
  return data;
}

// Downloads a file (CSV export) that needs the sign-in token.
export async function download(path, filename) {
  const res = await api(path, { raw: true });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const mediaUrl = (p) => (p && p.startsWith('/api/') ? API_URL + p : p);
