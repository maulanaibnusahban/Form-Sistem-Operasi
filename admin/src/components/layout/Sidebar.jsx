import { LayoutDashboard, Users, LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import Brand from './Brand.jsx';
import Button from '../ui/Button.jsx';

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/participants', label: 'Data Pendaftar', icon: Users },
];

export default function Sidebar({ onNavigate, onLogout, loggingOut, showBrand = true }) {
  return (
    <div className="sidebar-content">
      {showBrand && <Brand />}
      <nav className="sidebar-nav" aria-label="Navigasi admin">
        {navigation.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}>
            <Icon size={21} strokeWidth={2.2} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <p className="event-name">Seminar Nasional Teknik Informatika</p>
        <Button className="sidebar-logout" icon={LogOut} loading={loggingOut} onClick={onLogout}>
          {loggingOut ? 'Keluar…' : 'Keluar'}
        </Button>
      </div>
    </div>
  );
}
