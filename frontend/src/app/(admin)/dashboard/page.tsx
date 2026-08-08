'use client';

import { useEffect, useState } from 'react';
import { apiRequest, getAccessToken } from '@/lib/api';
import {
  ShoppingCart, PackageCheck, Clock, AlertTriangle,
  IndianRupee, Shield, TrendingUp, RefreshCw,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────

interface OrderLine {
  variant: { product: { name: string } };
}
interface Customer {
  firstName: string;
  lastName: string;
  email: string;
}
interface RecentOrder {
  id: string;
  orderNo: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  customer: Customer;
  lines: OrderLine[];
}
interface DashboardStats {
  totalOrders: number;
  activeRentals: number;
  confirmedPending: number;
  lateReturns: number;
  totalRevenue: number;
  depositsHeld: number;
  lateFeeTotal: number;
  statusCounts: Record<string, number>;
  recentOrders: RecentOrder[];
}

// ── Helpers ────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return '₹' + n.toLocaleString('en-IN');
}

const STATUS_META: Record<string, { label: string; dot: string }> = {
  DRAFT:         { label: 'Draft',         dot: 'bg-text-muted' },
  PENDING:       { label: 'Pending',       dot: 'bg-amber' },
  CONFIRMED:     { label: 'Confirmed',     dot: 'bg-teal' },
  PICKED_UP:     { label: 'Picked Up',     dot: 'bg-teal' },
  RETURNED:      { label: 'Returned',      dot: 'bg-ink/40' },
  LATE_RETURNED: { label: 'Late Return',   dot: 'bg-rust' },
  CANCELLED:     { label: 'Cancelled',     dot: 'bg-rust/60' },
};

function StatusBadge({ status }: { status: string }) {
  const m = STATUS_META[status] ?? { label: status, dot: 'bg-text-muted' };
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink/70">
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${m.dot}`} />
      {m.label}
    </span>
  );
}

// ── KPI Card ───────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  accent?: string; // Tailwind bg class for the icon box
  trend?: string;
}

function KpiCard({ label, value, sub, icon: Icon, accent = 'bg-ink', trend }: KpiCardProps) {
  return (
    <div className="bg-paper border border-ink/8 p-5 flex flex-col gap-4 group hover:border-ink/20 transition-colors">
      <div className="flex items-start justify-between">
        <div className={`${accent} p-2`}>
          <Icon className="w-4 h-4 text-paper" strokeWidth={1.75} />
        </div>
        {trend && (
          <span className="text-[10px] font-mono text-text-muted">{trend}</span>
        )}
      </div>
      <div>
        <p className="font-display text-2xl font-bold text-ink tracking-tight">{value}</p>
        <p className="text-xs text-text-muted mt-0.5">{label}</p>
        {sub && <p className="text-[11px] text-text-muted/70 font-mono mt-1">{sub}</p>}
      </div>
    </div>
  );
}

// ── Status bar ─────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED:     'bg-teal',
  PICKED_UP:     'bg-amber',
  RETURNED:      'bg-ink/20',
  LATE_RETURNED: 'bg-rust',
  CANCELLED:     'bg-rust/30',
  PENDING:       'bg-amber/50',
  DRAFT:         'bg-ink/10',
};

function OrderStatusBar({ statusCounts, total }: { statusCounts: Record<string, number>; total: number }) {
  if (total === 0) return null;
  const entries = Object.entries(statusCounts).filter(([, v]) => v > 0);
  return (
    <div className="space-y-3">
      {entries.map(([status, count]) => (
        <div key={status} className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 w-32 shrink-0">
            <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_COLORS[status] ?? 'bg-ink/20'}`} />
            <span className="text-xs text-ink/70">{STATUS_META[status]?.label ?? status}</span>
          </div>
          <div className="flex-1 h-1.5 bg-ink/5 overflow-hidden">
            <div
              className={`h-full ${STATUS_COLORS[status] ?? 'bg-ink/20'} transition-all`}
              style={{ width: `${Math.round((count / total) * 100)}%` }}
            />
          </div>
          <span className="text-xs font-mono text-text-muted w-6 text-right">{count}</span>
        </div>
      ))}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ data: DashboardStats }>('/dashboard/stats');
      setStats(res.data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-2 text-text-muted text-sm">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Loading dashboard…
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="border border-rust/30 bg-rust/5 p-4 text-sm text-rust">
        {error ?? 'No data available'}
        <button onClick={load} className="ml-3 underline text-xs">Retry</button>
      </div>
    );
  }

  return (
    <div id="admin-dashboard" className="space-y-6 max-w-6xl">
      {/* Page heading */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">Dashboard</h1>
          <p className="text-text-muted text-xs mt-0.5 font-mono">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-1.5 text-xs text-text-muted hover:text-ink border border-ink/10 px-3 py-1.5 hover:border-ink/20 transition-colors"
        >
          <RefreshCw className="w-3 h-3" />
          Refresh
        </button>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Total Orders"
          value={stats.totalOrders}
          icon={ShoppingCart}
          accent="bg-ink"
          sub={`${stats.confirmedPending} confirmed, awaiting pickup`}
        />
        <KpiCard
          label="Active Rentals"
          value={stats.activeRentals}
          icon={PackageCheck}
          accent="bg-teal"
          sub="Currently picked up"
        />
        <KpiCard
          label="Late Returns"
          value={stats.lateReturns}
          icon={AlertTriangle}
          accent="bg-rust"
          sub={stats.lateReturns > 0 ? `₹${(stats.lateFeeTotal).toLocaleString('en-IN')} fees charged` : 'None outstanding'}
        />
        <KpiCard
          label="Pending Confirmation"
          value={stats.confirmedPending}
          icon={Clock}
          accent="bg-amber"
          sub="Awaiting pickup schedule"
        />
      </div>

      {/* Revenue row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <KpiCard
          label="Total Revenue"
          value={fmt(stats.totalRevenue)}
          icon={IndianRupee}
          accent="bg-teal"
          sub="All paid invoices"
        />
        <KpiCard
          label="Deposits Held"
          value={fmt(stats.depositsHeld)}
          icon={Shield}
          accent="bg-ink"
          sub="Security deposits in HELD state"
        />
        <KpiCard
          label="Late Fee Income"
          value={fmt(stats.lateFeeTotal)}
          icon={TrendingUp}
          accent="bg-rust"
          sub="From all late returns"
        />
      </div>

      {/* Bottom: recent orders + status breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent orders table */}
        <div className="lg:col-span-2 border border-ink/8 bg-paper">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-ink/8">
            <h2 className="font-display text-sm font-semibold text-ink">Recent Orders</h2>
            <span className="text-[10px] font-mono text-text-muted">Latest 7</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-ink/[0.03] border-b border-ink/8">
                  <th className="text-left px-5 py-2.5 text-[11px] font-medium text-text-muted uppercase tracking-wide">Order</th>
                  <th className="text-left px-3 py-2.5 text-[11px] font-medium text-text-muted uppercase tracking-wide">Customer</th>
                  <th className="text-left px-3 py-2.5 text-[11px] font-medium text-text-muted uppercase tracking-wide hidden md:table-cell">Item</th>
                  <th className="text-left px-3 py-2.5 text-[11px] font-medium text-text-muted uppercase tracking-wide">Status</th>
                  <th className="text-right px-5 py-2.5 text-[11px] font-medium text-text-muted uppercase tracking-wide">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {stats.recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-ink/[0.02] transition-colors group">
                    <td className="px-5 py-3">
                      <span className="font-mono text-xs text-ink font-semibold">{order.orderNo}</span>
                      <p className="text-[10px] text-text-muted mt-0.5">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs text-ink font-medium">{order.customer.firstName} {order.customer.lastName}</p>
                      <p className="text-[10px] text-text-muted truncate max-w-[140px]">{order.customer.email}</p>
                    </td>
                    <td className="px-3 py-3 hidden md:table-cell">
                      <span className="text-xs text-ink/70 truncate max-w-[130px] block">
                        {order.lines[0]?.variant?.product?.name ?? '—'}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-mono text-xs text-ink font-semibold">{fmt(order.totalAmount)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Order status breakdown */}
        <div className="border border-ink/8 bg-paper">
          <div className="px-5 py-3.5 border-b border-ink/8">
            <h2 className="font-display text-sm font-semibold text-ink">Orders by Status</h2>
          </div>
          <div className="px-5 py-5">
            <OrderStatusBar statusCounts={stats.statusCounts} total={stats.totalOrders} />
          </div>

          {/* Deposit snapshot */}
          <div className="px-5 pb-5 mt-2 border-t border-ink/5 pt-4">
            <p className="text-[10px] font-mono text-text-muted uppercase tracking-wider mb-3">Deposit Snapshot</p>
            <div className="space-y-2">
              {[
                { label: 'Total Revenue', value: fmt(stats.totalRevenue), color: 'text-teal' },
                { label: 'Held Deposits', value: fmt(stats.depositsHeld), color: 'text-amber' },
                { label: 'Late Fees',     value: fmt(stats.lateFeeTotal), color: 'text-rust' },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between">
                  <span className="text-xs text-ink/60">{r.label}</span>
                  <span className={`text-xs font-mono font-semibold ${r.color}`}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
