import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu } from 'lucide-react';

function ProfileMenu({ admin, onLogout, loggingOut }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();
  const initials = admin.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'A';

  useEffect(() => {
    if (!open) return;
    function handleOutside(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div className="profile" ref={menuRef}>
      <button
        type="button"
        ref={triggerRef}
        className="profile-trigger"
        aria-label={`Profil administrator ${admin.name}`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((previous) => !previous)}
      >
        <span className="profile-avatar" aria-hidden="true">{initials}</span>
        <span className="profile-trigger-text"><strong>{admin.name}</strong><small>Administrator</small></span>
        <ChevronDown size={17} aria-hidden="true" className={open ? 'profile-chevron profile-chevron--open' : 'profile-chevron'} />
      </button>
      {open && (
        <div className="profile-menu" id={menuId}>
          <div className="profile-info">
            <strong>{admin.name}</strong>
            <span>@{admin.username}</span>
            <span className="profile-email">{admin.email}</span>
          </div>
          <button type="button" className="profile-logout" disabled={loggingOut} onClick={() => { setOpen(false); onLogout(); }}>
            <LogOut size={19} aria-hidden="true" /> Keluar
          </button>
        </div>
      )}
    </div>
  );
}

export default function Header({ title, admin, drawerOpen, onOpenDrawer, onLogout, loggingOut }) {
  return (
    <header className="topbar">
      <div className="topbar-title">
        <button type="button" className="icon-button mobile-menu-button" aria-label="Buka navigasi" aria-expanded={drawerOpen} onClick={onOpenDrawer}>
          <Menu size={23} aria-hidden="true" />
        </button>
        <h1>{title}</h1>
      </div>
      <ProfileMenu admin={admin} onLogout={onLogout} loggingOut={loggingOut} />
    </header>
  );
}
