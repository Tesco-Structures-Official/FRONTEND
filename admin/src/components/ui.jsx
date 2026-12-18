import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';
import { useApp } from '../context';

export function PageHeader({ title, subtitle, children, back }) {
  return (
    <header className="page-head">
      <div>
        {back}
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

export function Loading({ label = 'Loading…' }) {
  return <div className="loading"><span className="spinner" aria-hidden="true" /> {label}</div>;
}

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children && <div className="muted">{children}</div>}
    </div>
  );
}

const STATUS_STYLE = {
  new: 'pill--green', contacted: 'pill--amber', quoted: 'pill--slate', won: 'pill--teal', lost: 'pill--red',
  shortlisted: 'pill--slate', interview: 'pill--amber', hired: 'pill--teal', rejected: 'pill--red',
  published: 'pill--green', draft: 'pill--amber', open: 'pill--green', closed: 'pill--gray',
};
export function Pill({ value, children }) {
  return <span className={`pill ${STATUS_STYLE[value] || 'pill--gray'}`}>{children || value}</span>;
}

// Loads data from the API, with reload and error state.
// eslint-disable-next-line react-refresh/only-export-components
export function useLoad(path) {
  const { toast } = useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setError('');
      setData(await api(path));
    } catch (e) {
      setError(e.message);
      if (e.status !== 401) toast(e.message, 'error');
    }
  }, [path, toast]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);
  return { data, setData, error, reload: load };
}

export function Counter({ value, max }) {
  const n = (value || '').length;
  return <span className={`counter ${n > max ? 'is-over' : ''}`}>{n} / {max}</span>;
}

export function Tabs({ items, value, onChange, label }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value}
          className={`tab ${value === t.value ? 'is-active' : ''}`} onClick={() => onChange(t.value)}>
          {t.label}{t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
