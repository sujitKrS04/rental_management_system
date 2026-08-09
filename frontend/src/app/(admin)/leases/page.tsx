'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutList, Kanban, RefreshCw, ClipboardCheck, CheckCircle2,
  Package, Truck, RotateCcw, XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { KanbanBoard } from '@/components/domain/KanbanBoard';
import { useApi } from '@/hooks/useApi';
import { ordersApi, type AdminOrder } from '@/lib/adminApi';

// ── Status config ─────────────────────────────────────────────────────────────

type OrderStatus =
  | 'CONFIRMED' | 'INVOICED' | 'PICKED_UP'
  | 'RETURNED' | 'LATE_RETURNED' | 'CANCELLED';

const STATUS_TABS: { key: OrderStatus | 'ALL'; label: string }[] = [
  { key: 'ALL',          label: 'All' },
  { key: 'CONFIRMED',    label: 'Confirmed' },
  { key: 'INVOICED',     label: 'Invoiced' },
  { key: 'PICKED_UP',    label: 'Picked Up' },
  { key: 'RETURNED',     label: 'Returned' },
  { key: 'LATE_RETURNED',label: 'Late Return' },
  { key: 'CANCELLED',    label: 'Cancelled' },
];

const STATUS_VARIANT: Record<OrderStatus, 'muted' | 'warning' | 'active' | 'destructive' | 'outline'> = {
  CONFIRMED:     'warning',
  INVOICED:      'warning',
  PICKED_UP:     'active',
  RETURNED:      'muted',
  LATE_RETURNED: 'destructive',
  CANCELLED:     'destructive',
};

const STATUS_ACCENT: Record<OrderStatus, 'emerald' | 'violet' | 'crimson' | 'violet' | 'default'> = {
  CONFIRMED:     'violet',
  INVOICED:      'violet',
  PICKED_UP:     'emerald',
  RETURNED:      'default',
  LATE_RETURNED: 'crimson',
  CANCELLED:     'crimson',
};

const STATUS_ICON: Record<OrderStatus, React.ElementType> = {
  CONFIRMED:     ClipboardCheck,
  INVOICED:      Package,
  PICKED_UP:     Truck,
  RETURNED:      CheckCircle2,
  LATE_RETURNED: RotateCcw,
  CANCELLED:     XCircle,
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtAmount(n: number) {
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;
}

// ── Column definitions ────────────────────────────────────────────────────────

interface OrderRow {
  id: string;
  orderNo: string;
  customer: string;
  status: string;
  deliveryMethod: string;
  totalAmount: number;
  createdAt: string;
  linesSummary: string;
}

const COLUMNS: ColumnDef<OrderRow>[] = [
  {
    id: 'orderNo',
    header: 'Order #',
    accessorKey: 'orderNo',
    sortable: true,
    className: 'font-mono text-xs',
  },
  {
    id: 'customer',
    header: 'Customer',
    accessorKey: 'customer',
    sortable: true,
  },
  {
    id: 'status',
    header: 'Status',
    cell: (row) => (
      <Badge variant={STATUS_VARIANT[row.status as OrderStatus] ?? 'outline'} className="text-[10px]">
        {row.status.replace('_', ' ')}
      </Badge>
    ),
  },
  {
    id: 'linesSummary',
    header: 'Items',
    cell: (row) => <span className="text-xs text-muted-foreground truncate max-w-[160px] block">{row.linesSummary}</span>,
  },
  {
    id: 'totalAmount',
    header: 'Total',
    accessorKey: 'totalAmount',
    sortable: true,
    className: 'font-mono text-right',
    cell: (row) => fmtAmount(row.totalAmount),
  },
  {
    id: 'createdAt',
    header: 'Date',
    sortable: true,
    cell: (row) => <span className="text-xs text-muted-foreground">{fmtDate(row.createdAt)}</span>,
  },
];

// ── Main page ─────────────────────────────────────────────────────────────────

export default function LeasesPage() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('kanban'); // default kanban to showcase feature
  const [activeTab, setActiveTab] = useState<OrderStatus | 'ALL'>('ALL');

  const { data: orders, loading, error, refresh } = useApi(
    () => ordersApi.list().then((r) => r.data),
  );

  const filtered = useMemo(() => {
    if (!orders) return [];
    if (activeTab === 'ALL') return orders;
    return orders.filter((o) => o.status === activeTab);
  }, [orders, activeTab]);

  const rows: OrderRow[] = useMemo(() => {
    return filtered.map((o: AdminOrder) => ({
      id: o.id,
      orderNo: o.orderNo,
      customer: o.customer
        ? `${o.customer.firstName} ${o.customer.lastName}`
        : '—',
      status: o.status,
      deliveryMethod: o.deliveryMethod,
      totalAmount: Number(o.totalAmount),
      createdAt: o.createdAt,
      linesSummary: o.lines?.map((l) => l.variant.product.name).join(', ') ?? '—',
    }));
  }, [filtered]);

  // Kanban: RETURNED and LATE_RETURNED share one column, distinguished by badge
  const kanbanColumns = useMemo(() => {
    const all = orders ?? [];
    const PIPELINE: OrderStatus[] = ['CONFIRMED', 'INVOICED', 'PICKED_UP'];
    const cols = PIPELINE.map((s) => ({
      key: s,
      label: s.replace('_', ' '),
      accent: STATUS_ACCENT[s],
      items: all.filter((o) => o.status === s),
    }));

    // Returns column (RETURNED + LATE_RETURNED together)
    cols.push({
      key: 'RETURNED',
      label: 'Returned',
      accent: 'default' as const,
      items: all.filter((o) => o.status === 'RETURNED' || o.status === 'LATE_RETURNED'),
    });
    // Cancelled column
    cols.push({
      key: 'CANCELLED',
      label: 'Cancelled',
      accent: 'crimson' as const,
      items: all.filter((o) => o.status === 'CANCELLED'),
    });
    return cols;
  }, [orders]);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6 text-emerald" />
            Order Pipeline
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Full lifecycle view — from confirmation through return and deposit settlement.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* List / Kanban toggle */}
          <div className="flex border border-border">
            <button
              id="view-list-btn"
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${
                viewMode === 'list' ? 'bg-ink text-paper' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" /> List
            </button>
            <button
              id="view-kanban-btn"
              onClick={() => setViewMode('kanban')}
              className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${
                viewMode === 'kanban' ? 'bg-ink text-paper' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" /> Kanban
            </button>
          </div>
          <Button id="refresh-orders" variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="surface p-4 text-sm text-crimson border-crimson/20 bg-crimson/5">{error}</div>
      )}

      {viewMode === 'kanban' ? (
        <KanbanBoard
          columns={kanbanColumns}
          isLoading={loading}
          renderCard={(order) => {
            const status = order.status as OrderStatus;
            const Icon = STATUS_ICON[status] ?? Package;
            return (
              <div
                className="p-3 cursor-pointer hover:bg-ink/5 transition-colors"
                onClick={() => {
                  // Navigate to the most appropriate action page for this status
                  if (status === 'CONFIRMED' || status === 'INVOICED') router.push('/pickups');
                  else if (status === 'PICKED_UP') router.push('/returns');
                  else if (status === 'RETURNED' || status === 'LATE_RETURNED') router.push('/returns');
                  else router.push('/orders');
                }}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="font-mono text-xs font-semibold">{order.orderNo}</span>
                  <Badge variant={STATUS_VARIANT[status] ?? 'outline'} className="text-[10px] shrink-0">
                    <Icon className="w-2.5 h-2.5 mr-0.5" />
                    {status.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-sm font-medium truncate">
                  {order.customer
                    ? `${order.customer.firstName} ${order.customer.lastName}`
                    : '—'}
                </p>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {order.lines?.map((l) => l.variant.product.name).join(', ') ?? '—'}
                </p>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-border">
                  <span className="text-xs font-mono font-bold">{fmtAmount(Number(order.totalAmount))}</span>
                  <span className="text-[10px] text-muted-foreground">{fmtDate(order.createdAt)}</span>
                </div>
              </div>
            );
          }}
        />
      ) : (
        <>
          {/* Status tabs */}
          <div className="flex items-center gap-1 border-b border-border pb-0 overflow-x-auto">
            {STATUS_TABS.map((tab) => {
              const count = tab.key === 'ALL'
                ? (orders?.length ?? 0)
                : (orders?.filter((o) => o.status === tab.key).length ?? 0);
              return (
                <button
                  key={tab.key}
                  id={`tab-order-${tab.key.toLowerCase()}`}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap
                    ${activeTab === tab.key
                      ? 'border-ink text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                  {tab.label}
                  <span className={`ml-1.5 font-mono text-[10px] ${activeTab === tab.key ? 'text-foreground' : 'text-muted-foreground/60'}`}>
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          <DataTable
            columns={COLUMNS}
            data={rows}
            isLoading={loading}
            searchKey="orderNo"
            searchPlaceholder="Search by order #..."
            emptyMessage={
              activeTab === 'ALL'
                ? 'No orders yet.'
                : `No ${activeTab.toLowerCase().replace('_', ' ')} orders.`
            }
          />
        </>
      )}
    </div>
  );
}
