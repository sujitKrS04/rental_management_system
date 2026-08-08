'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { LayoutDashboard, CreditCard, LogOut, Package, ClipboardList, User, MapPin } from 'lucide-react';
import { CartIcon } from './CartIcon';

const NAV = [
  { label: 'Dashboard',  href: '/my-dashboard',  icon: LayoutDashboard },
  { label: 'Catalog',    href: '/catalog',        icon: Package },
  { label: 'My Orders',  href: '/my-orders',      icon: ClipboardList },
  { label: 'Payments',   href: '/my-payments',    icon: CreditCard },
  { label: 'Addresses',  href: '/my-addresses',   icon: MapPin },
  { label: 'Profile',    href: '/my-profile',     icon: User },
];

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
            <div className="w-5 h-7 bg-amber flex items-center justify-center">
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
                  ${active ? 'bg-amber text-ink' : 'text-paper/60 hover:text-paper hover:bg-paper/5'}`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={active ? 2.5 : 1.75} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User + cart + logout */}
      <div className="flex items-center gap-2">
        <CartIcon />
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-teal flex items-center justify-center text-paper text-[10px] font-bold">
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
