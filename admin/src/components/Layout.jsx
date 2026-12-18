import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Inbox, FileText, Images, Briefcase, Search, Settings, LogOut, Menu, X, ExternalLink } from 'lucide-react';
import { useApp } from '../context';
import PublishBar from './PublishBar';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/enquiries', label: 'Enquiries', icon: Inbox, badge: 'enquiries' },
  { to: '/blogs', label: 'Blogs', icon: FileText },
  { to: '/gallery', label: 'Gallery', icon: Images },
  { to: '/careers', label: 'Careers', icon: Briefcase, badge: 'applications' },
  { to: '/seo', label: 'SEO & redirects', icon: Search },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Logo() {
  return (
    <div className="logo">
      <span className="logo-mark" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0F1215" strokeWidth="2.4" strokeLinecap="round"><path d="M4 20 L20 4" /><path d="M4 13 L13 4" /><path d="M11 20 L20 11" /></svg>
      </span>
      <span className="logo-text"><strong>TESCO</strong><small>STRUCTURES</small></span>
    </div>
  );
}

export default function Layout() {
  const { user, logout, badges } = useApp();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  // Close the phone menu after moving to another page.
  const [path, setPath] = useState(location.pathname);
  if (path !== location.pathname) { setPath(location.pathname); setOpen(false); }

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="sidebar-top">
          <Logo />
          <button type="button" className="icon-btn sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav className="nav" aria-label="Admin">
          {NAV.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
              {badge && badges[badge] > 0 && <span className="nav-badge">{badges[badge]}</span>}
            </NavLink>
          ))}
        </nav>
        <a className="nav-link nav-site" href="https://www.tescostructures.com/" target="_blank" rel="noreferrer">
          <ExternalLink size={18} aria-hidden="true" /><span>View website</span>
        </a>
        <div className="sidebar-user">
          <div className="avatar" aria-hidden="true">{(user?.email || 'A')[0].toUpperCase()}</div>
          <div className="sidebar-user-text">
            <span>Admin</span>
            <small title={user?.email}>{user?.email}</small>
          </div>
          <button type="button" className="icon-btn" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={18} /></button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />}
      <div className="main">
        <header className="topbar">
          <button type="button" className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <PublishBar />
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
