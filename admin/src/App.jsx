import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from './context';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Enquiries from './pages/Enquiries';
import Blogs from './pages/Blogs';
import BlogEditor from './pages/BlogEditor';
import Gallery from './pages/Gallery';
import Careers from './pages/Careers';
import Seo from './pages/Seo';
import Settings from './pages/Settings';

export default function App() {
  const { user, checking } = useApp();
  const location = useLocation();

  if (checking) return <div className="boot"><span className="spinner" aria-label="Loading" /></div>;
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace state={{ from: location.pathname }} />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route path="/login" element={<Navigate to={location.state?.from || '/'} replace />} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="blogs" element={<Blogs />} />
        <Route path="blogs/new" element={<BlogEditor />} />
        <Route path="blogs/:id" element={<BlogEditor />} />
        <Route path="gallery" element={<Gallery />} />
        <Route path="careers" element={<Careers />} />
        <Route path="seo" element={<Seo />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
