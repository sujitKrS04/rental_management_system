'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  LayoutDashboard, CreditCard, LogOut, Package, ClipboardList, User, MapPin,
  Bell, CheckCheck,
} from 'lucide-react';
import { CartIcon } from './CartIcon';
import { useState, useEffect, useRef, useCallback } from 'react';
import { notificationsApi, type PortalNotification } from '@/lib/portalApi';

const NAV = [
  { label: 'Dashboard',  href: '/my-dashboard',  icon: LayoutDashboard },
  { label: 'Catalog',    href: '/catalog',        icon: Package },
  { label: 'My Orders',  href: '/my-orders',      icon: ClipboardList },
  { label: 'Payments',   href: '/my-payments',    icon: CreditCard },
  { label: 'Addresses',  href: '/my-addresses',   icon: MapPin },
  { label: 'Profile',    href: '/my-profile',     icon: User },
];

// ── Notification Panel ─────────────────────────────────────────────────────────

function NotificationPanel({
  notifications,
  unread,
  onMarkAllRead,
  onClose,
}: {
  notifications: PortalNotification[];
  unread: number;
  onMarkAllRead: () => void;
  onClose: () => void;
}) {
  function fmtTime(iso: string) {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }

  return (
    <div
      id="notification-panel"
      className="absolute right-0 top-full mt-2 w-80 bg-paper border border-border shadow-xl z-50 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <span className="text-xs font-semibold text-foreground uppercase tracking-widest">
          Notifications
        </span>
        {unread > 0 && (
          <button
            id="mark-all-read-btn"
            onClick={onMarkAllRead}
            className="flex items-center gap-1 text-[10px] text-emerald hover:text-emerald/80 transition-colors font-medium"
          >
            <CheckCheck className="w-3 h-3" />
            Mark all read
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-72 overflow-y-auto divide-y divide-border/50">
        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Bell className="w-6 h-6 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">No notifications yet.</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`px-4 py-3 text-xs transition-colors ${
                n.isRead ? 'bg-transparent' : 'bg-emerald/[0.04]'
              }`}
            >
              <div className="flex items-start gap-2">
                {!n.isRead && (
                  <span className="w-1.5 h-1.5 bg-emerald rounded-full shrink-0 mt-1" />
                )}
                <p className={`leading-relaxed flex-1 ${n.isRead ? 'text-muted-foreground pl-3.5' : 'text-foreground'}`}>
                  {n.message}
                </p>
              </div>
              <p className="text-[10px] text-muted-foreground/60 font-mono mt-1 pl-3.5">
                {fmtTime(n.createdAt)}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-border">
        <button onClick={onClose} className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">
          Close
        </button>
      </div>
    </div>
  );
}

// ── Bell Icon Button ───────────────────────────────────────────────────────────

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await notificationsApi.list();
      setNotifications(res.data.notifications);
      setUnread(res.data.unread);
    } catch { /* silently ignore if not logged in yet */ }
  }, []);

  // Fetch on mount + every 30 seconds
  useEffect(() => {
    void fetchNotifications();
    const timer = setInterval(() => void fetchNotifications(), 30000);
    return () => clearInterval(timer);
  }, [fetchNotifications]);

  // Mark all read when panel opens
  async function handleOpen() {
    setOpen((v) => !v);
    if (!open && unread > 0) {
      try {
        await notificationsApi.markAllRead();
        setUnread(0);
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      } catch { /* ignore */ }
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationsApi.markAllRead();
      setUnread(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch { /* ignore */ }
  }

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  return (
    <div className="relative" ref={panelRef}>
      <button
        id="notification-bell"
        onClick={handleOpen}
        className="relative flex items-center justify-center w-8 h-8 text-paper/60 hover:text-paper transition-colors"
        aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ''}`}
      >
        <Bell className="w-4 h-4" strokeWidth={1.75} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] bg-crimson text-paper text-[8px] font-bold rounded-full flex items-center justify-center px-0.5 tabular-nums">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <NotificationPanel
          notifications={notifications}
          unread={unread}
          onMarkAllRead={handleMarkAllRead}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

// ── PortalNav ──────────────────────────────────────────────────────────────────

export function PortalNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <header
      id="portal-header"
      className="h-14 flex items-center justify-between px-6 border-b border-ink/10 bg-ink sticky top-0 z-20"
    >
      {/* Logo */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center">
            <div className="w-5 h-7 bg-violet flex items-center justify-center">
              <span
                className="font-display font-black text-ink text-[7px] tracking-wider"
                style={{ writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}
              >
                R
              </span>
            </div>
            <div className="h-7 border-l-2 border-dashed border-paper/20 mx-0.5" />
            <div className="w-2 h-7 bg-paper/10" />
          </div>
          <span className="font-display font-semibold text-sm text-paper tracking-tight hidden sm:block">
            RMS <span className="text-paper/40">Portal</span>
          </span>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-1 ml-4">
          {NAV.map(({ label, href, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors
                  ${active ? 'bg-violet text-ink' : 'text-paper/60 hover:text-paper hover:bg-paper/5'}`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={active ? 2.5 : 1.75} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User + notification bell + cart + logout */}
      <div className="flex items-center gap-2">
        <NotificationBell />
        <CartIcon />
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-emerald flex items-center justify-center text-paper text-[10px] font-bold">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <span className="text-xs text-paper/60 hidden sm:block">{user?.firstName}</span>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-xs text-paper/40 hover:text-paper transition-colors px-2 py-1"
        >
          <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
