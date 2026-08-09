'use client';

import { useRouter } from 'next/navigation';
import {
  LayoutDashboard, ShoppingCart, Clock, CheckCircle2, ArrowRight,
} from 'lucide-react';
import { OrderCard, fmtCurrency } from '@/components/portal/OrderCard';
import { Button } from '@/components/ui/button';
import { useApi } from '@/hooks/useApi';
import { ordersApi, type Order } from '@/lib/portalApi';
import { useAuth } from '@/hooks/useAuth';

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  accent = 'emerald',
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
  accent?: 'emerald' | 'violet' | 'crimson';
}) {
  const accentClass = { emerald: 'text-emerald', violet: 'text-violet', crimson: 'text-crimson' }[accent];
  return (
    <div className="surface p-5 flex items-start gap-4">
      <div className={`w-9 h-9 bg-ink/5 flex items-center justify-center shrink-0 ${accentClass}`}>
        <Icon className="w-4.5 h-4.5" strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">{label}</p>
        <p className={`font-display font-bold text-xl tabular-nums mt-0.5 ${accentClass}`}>{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PortalDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();

  const { data: orders, loading } = useApi(
    () => ordersApi.myOrders().then((r) => r.data),
  );

  // Derived stats
  const totalOrders = orders?.length ?? 0;
  const activeRentals = orders?.filter((o: Order) => o.status === 'PICKED_UP').length ?? 0;
  const totalSpent = orders?.reduce((s: number, o: Order) => s + Number(o.totalAmount), 0) ?? 0;
  const recentOrders = orders?.slice(0, 3) ?? [];

  return (
    <div id="portal-dashboard" className="space-y-8">
      {/* Greeting */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6 text-emerald" />
            Welcome back{user?.firstName ? `, ${user.firstName}` : ''}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Here&apos;s a summary of your rental activity.
          </p>
        </div>
        <Button
          id="browse-catalog-dash-btn"
          onClick={() => router.push('/catalog')}
          className="shrink-0"
        >
          <ShoppingCart className="w-4 h-4" />
          Browse Catalog
        </Button>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-muted animate-pulse border border-border" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            icon={ShoppingCart}
            label="Total Orders"
            value={String(totalOrders)}
            sub="all time"
            accent="emerald"
          />
          <StatCard
            icon={Clock}
            label="Active Rentals"
            value={String(activeRentals)}
            sub="currently out"
            accent="violet"
          />
          <StatCard
            icon={CheckCircle2}
            label="Total Spent"
            value={fmtCurrency(totalSpent)}
            sub="rental + GST"
            accent="emerald"
          />
        </div>
      )}

      {/* Recent Orders */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-lg">Recent Orders</h2>
          {totalOrders > 3 && (
            <button
              onClick={() => router.push('/my-orders')}
              className="flex items-center gap-1 text-sm text-emerald hover:underline"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {loading && (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-muted animate-pulse border border-border" />
            ))}
          </div>
        )}

        {!loading && recentOrders.length === 0 && (
          <div className="surface p-8 text-center">
            <p className="text-muted-foreground text-sm">No orders yet.</p>
            <Button
              id="first-rental-btn"
              className="mt-4"
              onClick={() => router.push('/catalog')}
            >
              Start Your First Rental
            </Button>
          </div>
        )}

        {!loading && recentOrders.length > 0 && (
          <div className="space-y-3">
            {/* OrderCard — compact mode for dashboard */}
            {recentOrders.map((order: Order) => (
              <OrderCard
                key={order.id}
                order={order}
                compact
                onClick={() => router.push(`/my-orders/${order.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
