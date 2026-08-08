'use client';

import { useRouter } from 'next/navigation';
import { ClipboardList } from 'lucide-react';
import { OrderCard } from '@/components/portal/OrderCard';
import { useApi } from '@/hooks/useApi';
import { ordersApi } from '@/lib/portalApi';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';

export default function MyOrdersPage() {
  const router = useRouter();
  const { data: orders, loading, error } = useApi(
    () => ordersApi.myOrders().then((r) => r.data),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
          <ClipboardList className="w-6 h-6 text-teal" />
          My Orders
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Your rental history and active bookings.
        </p>
      </div>

      {loading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 bg-muted animate-pulse border border-border" />
          ))}
        </div>
      )}

      {error && (
        <div className="surface p-4 text-sm text-rust border-rust/20 bg-rust/5">{error}</div>
      )}

      {!loading && orders && orders.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title="No Orders Yet"
          description="You haven't placed any rental orders yet. Browse our catalog to select equipment and book a rental period."
          action={{
            label: "Explore Catalog",
            href: "/catalog",
          }}
        />
      )}

      {!loading && orders && orders.length > 0 && (
        <div className="space-y-3">
          {orders.map((order, idx) => (
            <div
              key={order.id}
              className={`animate-stagger stagger-${Math.min(idx + 1, 8)}`}
            >
              <OrderCard
                order={order}
                onClick={() => router.push(`/my-orders/${order.id}`)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
