import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/auth.js';
import Brand from './Brand.jsx';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';
import Dialog from '../ui/Dialog.jsx';
import Toast from '../ui/Toast.jsx';

const pageTitles = { '/dashboard': 'Dashboard', '/participants': 'Data Pendaftar' };

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const title = pageTitles[pathname.replace(/\/+$/, '')] || 'Panel Admin';
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const dismissFeedback = useCallback(() => setFeedback(null), []);

  useEffect(() => {
    document.title = `${title} — SEMNASTI`;
  }, [title]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    function onResize(event) {
      if (event.matches) closeDrawer();
    }
    desktop.addEventListener('change', onResize);
    return () => desktop.removeEventListener('change', onResize);
  }, [closeDrawer]);

  async function handleLogout() {
    if (loggingOut) return;
    closeDrawer();
    setLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      setFeedback({ tone: 'error', message: error.message });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#main-content">Lewati navigasi</a>
      <aside className="desktop-sidebar">
        <Sidebar onLogout={handleLogout} loggingOut={loggingOut} />
      </aside>
      <div className="workspace">
        <Header title={title} admin={admin} drawerOpen={drawerOpen} onOpenDrawer={() => setDrawerOpen(true)} onLogout={handleLogout} loggingOut={loggingOut} />
        <main className="main-content" id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      {drawerOpen && (
        <Dialog title="Navigasi" onClose={closeDrawer} variant="drawer">
          <div className="mobile-sidebar">
            <Brand />
            <Sidebar showBrand={false} onNavigate={closeDrawer} onLogout={handleLogout} loggingOut={loggingOut} />
          </div>
        </Dialog>
      )}
      <Toast feedback={feedback} onClose={dismissFeedback} />
    </div>
  );
}
