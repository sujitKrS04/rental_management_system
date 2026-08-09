'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  ReceiptText,
  Tag,
  Clock,
  CalendarDays,
  CalendarRange,
  FileText,
  Settings,
  LogOut,
  ChevronRight,
  ClipboardList,
  Truck,
  RotateCcw,
  Wrench,
  LayoutDashboard as Pipeline,
} from 'lucide-react';

type NavItem =
  | { type?: 'link'; label: string; href: string; icon: React.ElementType }
  | { type: 'divider'; label: string };

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',    href: '/dashboard',    icon: LayoutDashboard },
  // ── Catalog Config ──────────────────────────────────────────────────────
  { type: 'divider', label: 'Catalog' },
  { label: 'Products',            href: '/products',              icon: Package },
  { label: 'Pricelists',          href: '/pricelists',            icon: Tag },
  { label: 'Rental Periods',      href: '/rental-periods',        icon: CalendarDays },
  { label: 'Late Fee Rules',      href: '/late-fees',             icon: Clock },
  { label: 'Quotation Templates', href: '/quotation-templates',   icon: FileText },
  // ── Operations ──────────────────────────────────────────────────────────
  { type: 'divider', label: 'Operations' },
  { label: 'Order Pipeline', href: '/leases',    icon: Pipeline },
  { label: 'Schedule',       href: '/schedule',  icon: CalendarRange },
  { label: 'Orders',         href: '/orders',    icon: ShoppingCart },
  { label: 'Quotations',     href: '/quotations', icon: ClipboardList },
  { label: 'Pickups',        href: '/pickups',    icon: Truck },
  { label: 'Returns',        href: '/returns',    icon: RotateCcw },
  { label: 'Repairs',        href: '/repairs',    icon: Wrench },
  { label: 'Customers',      href: '/customers',  icon: Users },
  { label: 'Invoices',       href: '/invoices',  icon: ReceiptText },
  { label: 'Settings',       href: '/settings',   icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside
      id="admin-sidebar"
      className="w-60 shrink-0 bg-ink text-paper flex flex-col h-screen overflow-hidden"
    >
      {/* Logo / brand */}
      <div className="h-14 flex items-center px-5 border-b border-paper/10 gap-3 shrink-0">
        {/* Ticket logo mark */}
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
        <span className="font-display font-semibold text-sm text-paper tracking-tight">
          RMS <span className="text-violet">Admin</span>
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        {NAV_ITEMS.map((item, idx) => {
          if (item.type === 'divider') {
            return (
              <div key={idx} className="pt-3 pb-1 px-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-paper/30">
                  {item.label}
                </span>
              </div>
            );
          }
          const { label, href, icon: Icon } = item as { label: string; href: string; icon: React.ElementType };
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              className={`group flex items-center gap-3 px-3 py-2.5 text-sm rounded-none transition-all
                ${active
                  ? 'bg-violet text-ink font-semibold'
                  : 'text-paper/60 hover:text-paper hover:bg-paper/5'
                }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2.5 : 1.75} />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight className="w-3 h-3 opacity-60" />}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-paper/10 px-3 py-4 shrink-0">
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-7 h-7 bg-emerald flex items-center justify-center text-paper text-xs font-bold shrink-0">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-paper truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-[10px] text-paper/40 font-mono truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-paper/50 hover:text-crimson hover:bg-paper/5 transition-colors"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.75} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
