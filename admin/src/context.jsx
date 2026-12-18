import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler, mediaUrl } from './api';

const AppContext = createContext(null);
// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => useContext(AppContext);

let toastId = 0;

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(getToken()));
  const [toasts, setToasts] = useState([]);
  const [publish, setPublish] = useState(null);
  const [pendingImages, setPendingImages] = useState({});
  const [badges, setBadges] = useState({ enquiries: 0, applications: 0 });
  const timers = useRef({});

  const toast = useCallback((message, type = 'success') => {
    const id = ++toastId;
    setToasts((t) => [...t, { id, message, type }]);
    timers.current[id] = setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === 'error' ? 7000 : 3500);
  }, []);
  const dismissToast = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  const logout = useCallback(() => {
    setToken('');
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    if (!getToken()) return;
    api('/api/auth/me')
      .then((me) => setUser(me))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  const login = async (email, password, remember) => {
    const res = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    setToken(res.token, remember);
    setUser({ email: res.email });
  };

  // Unpublished changes, waiting images and inbox counts, refreshed after edits.
  const refresh = useCallback(async () => {
    if (!getToken()) return;
    try {
      const [p, imgs, d] = await Promise.all([
        api('/api/admin/publish'),
        api('/api/admin/media/pending'),
        api('/api/admin/dashboard'),
      ]);
      setPublish(p);
      setPendingImages(imgs);
      setBadges({ enquiries: d.enquiries.new, applications: d.applications.new });
    } catch {
      /* shown where it matters */
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user) refresh();
  }, [user, refresh]);

  // Images uploaded but not on the website yet are shown from the API.
  const imageSrc = useCallback((path) => (path && pendingImages[path] ? mediaUrl(pendingImages[path]) : path), [pendingImages]);

  const value = useMemo(() => ({
    user, checking, login, logout, toast, publish, refresh, imageSrc, badges,
  }), [user, checking, toast, publish, refresh, imageSrc, badges, logout]);

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.type}`}>
            <span>{t.message}</span>
            <button type="button" className="toast-x" onClick={() => dismissToast(t.id)} aria-label="Dismiss">×</button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}
