'use client';

import { useMemo } from 'react';
import { ShoppingCart, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { useApi } from '@/hooks/useApi';
import { ordersApi, type AdminOrder } from '@/lib/adminApi';

function fmtDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function fmtCurrency(v: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(v);
}

export default function AdminOrdersPage() {
  const { data: orders, loading, error, refresh } = useApi(
    () => ordersApi.list().then((r) => r.data)
  );

  const columns: ColumnDef<AdminOrder>[] = useMemo(
    () => [
      {
        id: 'orderNo',
        header: 'Order #',
        accessorKey: 'orderNo',
        sortable: true,
        className: 'font-mono text-xs font-semibold',
      },
      {
        id: 'customer',
        header: 'Customer',
        cell: (row) => (
          <div>
            <p className="font-medium text-sm">{row.customer?.firstName} {row.customer?.lastName}</p>
            <p className="text-xs text-muted-foreground">{row.customer?.email}</p>
          </div>
        ),
      },
      {
        id: 'items',
        header: 'Items',
        cell: (row) => {
          const count = row.lines?.length || 0;
          return (
            <div className="max-w-xs truncate">
              <p className="text-[10px] text-muted-foreground font-mono">
                {count} item line{count !== 1 ? 's' : ''}
              </p>
            </div>
          );
        },
      },
      {
        id: 'totalAmount',
        header: 'Amount',
        sortable: true,
        accessorKey: 'totalAmount',
        cell: (row) => (
          <span className="font-medium">{fmtCurrency(Number(row.totalAmount))}</span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        sortable: true,
        accessorKey: 'status',
        cell: (row) => (
          <Badge
            variant={row.status === 'CONFIRMED' ? 'active' : 'default'}
            className="text-[10px]"
          >
            {row.status}
          </Badge>
        ),
      },
      {
        id: 'createdAt',
        header: 'Date',
        sortable: true,
        accessorKey: 'createdAt',
        cell: (row) => (
          <span className="text-xs text-muted-foreground">{fmtDate(row.createdAt)}</span>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-emerald" />
            Orders
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            View all rental orders placed by customers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button id="refresh-orders" variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="surface p-4 text-sm text-crimson border-crimson/20 bg-crimson/5">{error}</div>
      )}

      <DataTable
        columns={columns}
        data={orders || []}
        isLoading={loading}
        searchKey="orderNo"
        searchPlaceholder="Search by order #..."
        emptyMessage="No orders found."
      />
    </div>
  );
}
