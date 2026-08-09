'use client';

import { useEffect, useState, useRef } from 'react';
import { apiRequest } from '@/lib/api';
import {
  PackageCheck, CalendarClock, Truck, RotateCcw,
  AlertTriangle, IndianRupee, Shield, TrendingUp,
  RefreshCw, ArrowRight,
} from 'lucide-react';
import Link from 'next/link';

// ── Types ──────────────────────────────────────────────────────────────────────

interface RecentOrder {
  id: string;
  orderNo: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  customer: { firstName: string; lastName: string; email: string };
  lines: { variant: { product: { name: string } } }[];
}

interface DashboardMetrics {
  activeRentals: number;
  rentalsDueToday: number;
  upcomingPickups: number;
  upcomingReturns: number;
  overdueRentals: number;
  rentalRevenue: number;
  depositsHeld: number;
  lateFeeCollection: number;
  totalOrders: number;
  statusCounts: Record<string, number>;
  recentOrders: RecentOrder[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtCurrency(v: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(v);
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

const STATUS_META: Record<string, { label: string; dot: string }> = {
  CONFIRMED:     { label: 'Confirmed',     dot: 'bg-emerald' },
  INVOICED:      { label: 'Invoiced',      dot: 'bg-emerald/60' },
  PICKED_UP:     { label: 'Picked Up',     dot: 'bg-violet' },
  RETURNED:      { label: 'Returned',      dot: 'bg-ink/30' },
  LATE_RETURNED: { label: 'Late Return',   dot: 'bg-crimson' },
  CANCELLED:     { label: 'Cancelled',     dot: 'bg-crimson/40' },
};

const STATUS_BAR_COLORS: Record<string, string> = {
  CONFIRMED:     'bg-emerald',
  INVOICED:      'bg-emerald/50',
  PICKED_UP:     'bg-violet',
  RETURNED:      'bg-ink/20',
  LATE_RETURNED: 'bg-crimson',
  CANCELLED:     'bg-crimson/30',
};

// ── Stagger hook ───────────────────────────────────────────────────────────────

function useStagger(count: number, offsetMs = 100, enabled = true) {
  const [visible, setVisible] = useState<boolean[]>(Array(count).fill(false));
  const ran = useRef(false);

  useEffect(() => {
    if (!enabled) return;          // wait until data is ready
    if (ran.current) return;
    ran.current = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 0; i < count; i++) {
      timers.push(
        setTimeout(() => {
          setVisible((prev) => {
            const next = [...prev];
            next[i] = true;
            return next;
          });
        }, i * offsetMs),
      );
    }
    return () => timers.forEach(clearTimeout);
  }, [count, offsetMs, enabled]);

  return visible;
}

// ── Widget Card ────────────────────────────────────────────────────────────────

interface WidgetProps {
  idx: number;
  visible: boolean;
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  /** Only the Overdue widget gets the crimson accent. Everything else is neutral. */
  isAlert?: boolean;
  href?: string;
}

function Widget({ idx, visible, label, value, sub, icon: Icon, isAlert = false, href }: WidgetProps) {
  const card = (
    <div
      className={`
        surface p-5 flex flex-col gap-4 group
        transition-all duration-500 ease-out
        ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        ${isAlert ? 'border-crimson/30 bg-crimson/[0.03]' : 'hover:border-ink/20'}
        ${href ? 'cursor-pointer' : ''}
      `}
      style={{ transitionDelay: `${idx * 100}ms` }}
    >
      {/* Icon row */}
      <div className="flex items-start justify-between">
        <div className={`w-9 h-9 flex items-center justify-center shrink-0 ${isAlert ? 'bg-crimson/10' : 'bg-ink/5'}`}>
          <Icon
            className={`w-4 h-4 ${isAlert ? 'text-crimson' : 'text-foreground/50'}`}
            strokeWidth={1.5}
          />
        </div>
        {href && (
          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/30 group-hover:text-muted-foreground transition-colors" />
        )}
      </div>

      {/* Value */}
      <div>
        <p className={`font-mono text-3xl font-bold tabular-nums tracking-tight leading-none
          ${isAlert ? 'text-crimson' : 'text-foreground'}`}>
          {value}
        </p>
        <p className="text-xs text-muted-foreground mt-1.5 font-medium">{label}</p>
        {sub && (
          <p className="text-[10px] text-muted-foreground/60 font-mono mt-1">{sub}</p>
        )}
      </div>
    </div>
  );

  if (href) {
    return <Link href={href} id={`widget-${label.toLowerCase().replace(/\s+/g, '-')}`}>{card}</Link>;
  }
  return card;
}

// ── Section divider ────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-3 mt-2">
      {children}
    </p>
  );
}

// ── StatusBar ──────────────────────────────────────────────────────────────────

function StatusBar({ statusCounts, total }: { statusCounts: Record<string, number>; total: number }) {
  if (total === 0) return <p className="text-xs text-muted-foreground">No orders yet.</p>;
  const entries = Object.entries(statusCounts).filter(([, v]) => v > 0);
  return (
    <div className="space-y-2.5">
      {entries.map(([status, count]) => (
        <div key={status} className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 w-28 shrink-0">
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_BAR_COLORS[status] ?? 'bg-ink/20'}`} />
            <span className="text-[11px] text-muted-foreground truncate">
              {STATUS_META[status]?.label ?? status}
            </span>
          </div>
          <div className="flex-1 h-1 bg-ink/5 overflow-hidden">
            <div
              className={`h-full transition-all duration-700 ${STATUS_BAR_COLORS[status] ?? 'bg-ink/20'}`}
              style={{ width: `${Math.round((count / total) * 100)}%` }}
            />
          </div>
          <span className="text-[11px] font-mono text-muted-foreground w-5 text-right tabular-nums">{count}</span>
        </div>
      ))}
    </div>
  );
}

// ── Recent Orders table ────────────────────────────────────────────────────────

function RecentOrdersTable({ orders }: { orders: RecentOrder[] }) {
  if (orders.length === 0) {
    return <p className="text-xs text-muted-foreground px-5 py-4">No orders yet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-ink/[0.03] border-b border-border">
            {['Order', 'Customer', 'Item', 'Status', 'Amount'].map((h, i) => (
              <th
                key={h}
                className={`py-2.5 text-[10px] font-medium text-muted-foreground uppercase tracking-widest
                  ${i === 0 ? 'pl-5 pr-3 text-left' : i === 4 ? 'pr-5 pl-3 text-right' : 'px-3 text-left'}
                  ${i === 2 ? 'hidden md:table-cell' : ''}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-ink/[0.015] transition-colors group">
              <td className="pl-5 pr-3 py-3">
                <span className="font-mono text-xs font-semibold text-foreground">{order.orderNo}</span>
                <p className="text-[10px] text-muted-foreground mt-0.5">{fmtDate(order.createdAt)}</p>
              </td>
              <td className="px-3 py-3">
                <p className="text-xs font-medium text-foreground">
                  {order.customer.firstName} {order.customer.lastName}
                </p>
                <p className="text-[10px] text-muted-foreground truncate max-w-[140px]">{order.customer.email}</p>
              </td>
              <td className="px-3 py-3 hidden md:table-cell">
                <span className="text-xs text-muted-foreground truncate max-w-[130px] block">
                  {order.lines[0]?.variant?.product?.name ?? '—'}
                </span>
              </td>
              <td className="px-3 py-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_META[order.status]?.dot ?? 'bg-ink/20'}`} />
                  {STATUS_META[order.status]?.label ?? order.status}
                </span>
              </td>
              <td className="pr-5 pl-3 py-3 text-right">
                <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                  {fmtCurrency(Number(order.totalAmount))}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ data: DashboardMetrics }>('/dashboard/metrics');
      setMetrics(res.data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { void load(); }, []);

  // 8 operational widgets + 3 financial widgets = 11 total staggered items.
  // enabled only after metrics are loaded so the stagger fires on the real layout,
  // not during the loading skeleton phase.
  const visible = useStagger(11, 80, !!metrics);

  // ── Loading skeleton ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl animate-pulse">
        <div className="h-8 bg-ink/5 w-48" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="surface h-32 bg-ink/[0.02]" />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="surface h-24 bg-ink/[0.02]" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="surface border-crimson/20 bg-crimson/5 p-5 text-sm text-crimson flex items-center gap-3">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        {error ?? 'No data available.'}
        <button onClick={() => load()} className="ml-auto underline text-xs text-crimson/70 hover:text-crimson">
          Retry
        </button>
      </div>
    );
  }

  // ── Derived ──────────────────────────────────────────────────────────────────
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <div id="admin-dashboard" className="space-y-6 max-w-6xl">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">{today}</p>
        </div>
        <button
          id="dashboard-refresh"
          onClick={() => load(true)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground
            border border-border px-3 py-1.5 hover:border-ink/20 transition-colors"
        >
          <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* ── Operational Metrics (8 widgets, 100ms stagger each) ─────────────── */}
      <div>
        <SectionLabel>Operational overview</SectionLabel>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Widget
            idx={0} visible={visible[0]}
            label="Active Rentals"
            value={metrics.activeRentals}
            sub="Currently out with customers"
            icon={PackageCheck}
            href="/returns"
          />
          <Widget
            idx={1} visible={visible[1]}
            label="Due Today"
            value={metrics.rentalsDueToday}
            sub="Lines ending today"
            icon={CalendarClock}
            href="/returns"
          />
          <Widget
            idx={2} visible={visible[2]}
            label="Upcoming Pickups"
            value={metrics.upcomingPickups}
            sub="Scheduled in next 7 days"
            icon={Truck}
            href="/pickups"
          />
          <Widget
            idx={3} visible={visible[3]}
            label="Upcoming Returns"
            value={metrics.upcomingReturns}
            sub="Expected in next 7 days"
            icon={RotateCcw}
            href="/returns"
          />

          {/* Overdue — the ONLY crimson-accented widget. Intentional signal, not decoration. */}
          <Widget
            idx={4} visible={visible[4]}
            label="Overdue Rentals"
            value={metrics.overdueRentals}
            sub={metrics.overdueRentals > 0 ? 'Past due date, not yet returned' : 'None — all on track'}
            icon={AlertTriangle}
            isAlert
            href="/returns"
          />

          {/* Remaining operational slots — neutral treatment */}
          <Widget
            idx={5} visible={visible[5]}
            label="Total Orders"
            value={metrics.totalOrders}
            sub="All time"
            icon={PackageCheck}
          />
          <Widget
            idx={6} visible={visible[6]}
            label="Late Returns"
            value={metrics.statusCounts['LATE_RETURNED'] ?? 0}
            sub="Settled with late fee"
            icon={AlertTriangle}
          />
          <Widget
            idx={7} visible={visible[7]}
            label="Confirmed Pending"
            value={metrics.statusCounts['CONFIRMED'] ?? 0}
            sub="Awaiting pickup schedule"
            icon={CalendarClock}
          />
        </div>
      </div>

      {/* ── Financial Metrics (3 widgets, stagger continues from index 8) ────── */}
      <div>
        <SectionLabel>Financial snapshot</SectionLabel>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Widget
            idx={8} visible={visible[8]}
            label="Revenue from Rentals"
            value={fmtCurrency(metrics.rentalRevenue)}
            sub="Rental payments received (PAID)"
            icon={IndianRupee}
          />
          <Widget
            idx={9} visible={visible[9]}
            label="Security Deposits Held"
            value={fmtCurrency(metrics.depositsHeld)}
            sub="Deposits in HELD state"
            icon={Shield}
          />
          <Widget
            idx={10} visible={visible[10]}
            label="Late Fee Collection"
            value={fmtCurrency(metrics.lateFeeCollection)}
            sub="Total capped late fees applied"
            icon={TrendingUp}
          />
        </div>
      </div>

      {/* ── Bottom panel: Recent Orders + Status breakdown ─────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Recent Orders */}
        <div className="lg:col-span-2 surface overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
            <h2 className="font-display text-sm font-semibold text-foreground">Recent Orders</h2>
            <span className="text-[10px] font-mono text-muted-foreground">Latest 8</span>
          </div>
          <RecentOrdersTable orders={metrics.recentOrders} />
        </div>

        {/* Right panel */}
        <div className="surface flex flex-col">
          {/* Status breakdown */}
          <div className="px-5 py-4 border-b border-border flex-1">
            <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-3">
              Orders by Status
            </p>
            <StatusBar statusCounts={metrics.statusCounts} total={metrics.totalOrders} />
          </div>

          {/* Deposit & fee snapshot */}
          <div className="px-5 py-4">
            <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-3">
              Financial Breakdown
            </p>
            <div className="space-y-2.5">
              {[
                { label: 'Rental Revenue',     value: fmtCurrency(metrics.rentalRevenue),     color: 'text-emerald' },
                { label: 'Deposits Held',       value: fmtCurrency(metrics.depositsHeld),      color: 'text-violet' },
                { label: 'Late Fee Income',     value: fmtCurrency(metrics.lateFeeCollection), color: 'text-crimson' },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{r.label}</span>
                  <span className={`text-xs font-mono font-semibold tabular-nums ${r.color}`}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
