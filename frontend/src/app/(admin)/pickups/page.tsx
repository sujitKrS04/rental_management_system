'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  Truck,
  RefreshCw,
  CheckCircle2,
  Clock,
  Package,
  Loader2,
  CheckSquare,
  Square,
  ShieldCheck,
  UserCheck,
  MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { Modal } from '@/components/domain/Modal';
import { FormField } from '@/components/domain/FormField';
import { Input } from '@/components/ui/input';
import { useApi } from '@/hooks/useApi';
import {
  pickupsApi,
  pickupsRouteApi,
  barcodeApi,
  type ScheduledPickupOrder,
  type OptimizeRouteResult,
} from '@/lib/adminApi';
import { BarcodeScanner } from '@/components/domain/BarcodeScanner';

// ── Formatters & Helpers ──────────────────────────────────────────────────────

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

interface PickupRow {
  id: string;
  orderNo: string;
  sequenceNo: number;
  customerName: string;
  customerEmail: string;
  status: ScheduledPickupOrder['status'];
  deliveryMethod: ScheduledPickupOrder['deliveryMethod'];
  handledByAdmin: string;
  lineItemsCount: number;
  lineItemsSummary: string;
  totalAmount: number;
  confirmedAt: string | null;
  rawOrder: ScheduledPickupOrder;
}

// ── Stat Card Component ───────────────────────────────────────────────────────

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
  const accentClass = {
    emerald: 'text-emerald',
    violet: 'text-violet',
    crimson: 'text-crimson',
  }[accent];

  return (
    <div className="surface p-4 flex items-start gap-3">
      <div className={`w-9 h-9 bg-ink/5 flex items-center justify-center shrink-0 ${accentClass}`}>
        <Icon className="w-4 h-4" strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">{label}</p>
        <p className={`font-display font-bold text-xl tabular-nums mt-0.5 ${accentClass}`}>{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── Modal Form for Confirming Pickup ──────────────────────────────────────────

interface ConfirmPickupModalProps {
  order: ScheduledPickupOrder;
  onConfirm: (sequenceNo: number, items: { description: string; isChecked: boolean }[]) => Promise<void>;
  submitting: boolean;
  error: string;
}

function ConfirmPickupModalForm({
  order,
  onConfirm,
  submitting,
  error,
}: ConfirmPickupModalProps) {
  const [sequenceNo, setSequenceNo] = useState<number>(order.pickup?.sequenceNo ?? 1);

  // Initialize checklist items from order lines + standard checks
  const initialChecklist = useMemo(() => {
    const items: { description: string; isChecked: boolean; sku?: string }[] = [];

    // Line-specific items start unchecked so scanner can verify them
    order.lines.forEach((l) => {
      items.push({
        description: `[${l.variant.sku}] ${l.variant.product.name} (Qty: ${l.quantity}) — Equipment inspected`,
        isChecked: false,
        sku: l.variant.sku,
      });
    });

    // Standard operational checklist items
    items.push({
      description: 'Power cables, chargers, and standard accessories included',
      isChecked: false,
    });
    items.push({
      description: 'Customer photo ID & pickup authorization verified',
      isChecked: false,
    });
    items.push({
      description: 'Rental agreement & return condition guidelines explained to customer',
      isChecked: false,
    });

    return items;
  }, [order]);

  const [checklist, setChecklist] = useState<{ description: string; isChecked: boolean; sku?: string }[]>(initialChecklist);
  const [showScanner, setShowScanner] = useState(false);
  const [scanError, setScanError] = useState('');

  function toggleCheck(index: number) {
    setChecklist((prev) =>
      prev.map((item, i) => (i === index ? { ...item, isChecked: !item.isChecked } : item)),
    );
  }

  async function handleScan(code: string) {
    setScanError('');
    try {
      const res = await barcodeApi.lookup(code);
      const sku = res.data.sku;
      
      setChecklist((prev) => {
        const next = [...prev];
        const matchIdx = next.findIndex((item) => item.sku === sku && !item.isChecked);
        
        if (matchIdx >= 0) {
          next[matchIdx] = { ...next[matchIdx], isChecked: true };
          return next;
        }
        
        // If already checked or not found
        const alreadyChecked = next.some((item) => item.sku === sku && item.isChecked);
        if (alreadyChecked) throw new Error(`Item ${sku} already verified.`);
        throw new Error(`Item ${sku} not part of this order.`);
      });
      setShowScanner(false);
    } catch (e: unknown) {
      setScanError(e instanceof Error ? e.message : 'Item lookup failed');
    }
  }

  function handleFormSubmit() {
    onConfirm(sequenceNo, checklist);
  }

  const allChecked = checklist.every((item) => item.isChecked);

  return (
    <div className="space-y-4">
      {/* Order Info Summary */}
      <div className="bg-muted/40 p-3.5 border border-border space-y-1.5 text-xs">
        <div className="flex justify-between items-center">
          <span className="font-mono font-bold text-foreground">{order.orderNo}</span>
          <Badge variant="outline" className="text-[10px]">
            {order.deliveryMethod === 'SHIPPING' ? 'Shipped Delivery' : 'Store Pickup'}
          </Badge>
        </div>
        <p className="text-muted-foreground">
          Customer: <strong>{order.customer.firstName} {order.customer.lastName}</strong> ({order.customer.email})
        </p>
        <p className="text-muted-foreground">
          Total Rental Amount: <strong>{fmtCurrency(Number(order.totalAmount))}</strong>
        </p>
      </div>

      {/* Sequence No Input */}
      <FormField label="Dispatch Sequence #" htmlFor="pickup-sequence" hint="Route order or sequence index for daily schedule">
        <Input
          id="pickup-sequence"
          type="number"
          min={1}
          value={sequenceNo}
          onChange={(e) => setSequenceNo(Number(e.target.value))}
          className="font-mono"
        />
      </FormField>

      {/* Checklist items */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Pickup Verification Checklist
          </label>
          <span className="text-[10px] text-muted-foreground font-mono">
            {checklist.filter((c) => c.isChecked).length} / {checklist.length} verified
          </span>
        </div>

        {/* Scanner toggle */}
        {!showScanner ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full text-xs"
            onClick={() => setShowScanner(true)}
          >
            Scan to Verify Item
          </Button>
        ) : (
          <div className="surface p-3 space-y-3">
            <BarcodeScanner onScan={handleScan} onClose={() => setShowScanner(false)} />
            {scanError && <p className="text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2">{scanError}</p>}
          </div>
        )}

        <div className="space-y-1.5 border border-border p-3 bg-card max-h-56 overflow-y-auto">
          {checklist.map((item, idx) => (
            <button
              key={idx}
              type="button"
              id={`checklist-item-${idx}`}
              onClick={() => toggleCheck(idx)}
              className="w-full flex items-start gap-2.5 text-left p-2 hover:bg-muted/50 rounded transition-colors text-xs"
            >
              {item.isChecked ? (
                <CheckSquare className="w-4 h-4 text-emerald shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              )}
              <span className={item.isChecked ? 'text-foreground font-medium' : 'text-muted-foreground'}>
                {item.description}
              </span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2">{error}</p>
      )}

      <Button
        id="confirm-pickup-modal-submit"
        className="w-full"
        disabled={submitting || !allChecked}
        onClick={handleFormSubmit}
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Confirming Pickup…
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4" /> Confirm Pickup Dispatch
          </>
        )}
      </Button>

      {!allChecked && (
        <p className="text-[11px] text-muted-foreground text-center">
          * Please verify all checklist items before confirming pickup.
        </p>
      )}
    </div>
  );
}

// ── Main Page Component ───────────────────────────────────────────────────────

export default function PickupsPage() {
  const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING' | 'PICKED_UP'>('PENDING');

  const { data: scheduledOrders, loading, error, refresh } = useApi(
    () => pickupsApi.list().then((r) => r.data),
  );

  // Selected Order for Confirm Pickup Modal
  const [selectedOrder, setSelectedOrder] = useState<ScheduledPickupOrder | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState('');

  // Route Optimization UI
  const [optimizeSubmitting, setOptimizeSubmitting] = useState(false);
  const [optimizeError, setOptimizeError] = useState('');
  const [routeResult, setRouteResult] = useState<OptimizeRouteResult | null>(null);
  const [routeModalOpen, setRouteModalOpen] = useState(false);

  const handleOptimizeRoute = async () => {
    setOptimizeSubmitting(true);
    setOptimizeError('');
    try {
      const res = await pickupsRouteApi.optimizeRoute();
      setRouteResult(res.data);
      setRouteModalOpen(true);
      // Data is updated in DB, refresh the background table
      refresh();
    } catch (err: unknown) {
      setOptimizeError(err instanceof Error ? err.message : 'Failed to optimize route');
    } finally {
      setOptimizeSubmitting(false);
    }
  };

  // Filtering
  const filteredOrders = useMemo(() => {
    if (!scheduledOrders) return [];
    if (activeTab === 'ALL') return scheduledOrders;
    if (activeTab === 'PENDING') {
      return scheduledOrders.filter((o) => o.status === 'CONFIRMED' || o.status === 'INVOICED');
    }
    return scheduledOrders.filter((o) => o.status === 'PICKED_UP');
  }, [scheduledOrders, activeTab]);

  // Derived Stats
  const totalCount = scheduledOrders?.length ?? 0;
  const pendingCount = scheduledOrders?.filter((o) => o.status === 'CONFIRMED' || o.status === 'INVOICED').length ?? 0;
  const completedCount = scheduledOrders?.filter((o) => o.status === 'PICKED_UP').length ?? 0;

  // Confirm Pickup Action Handler
  const handleConfirmPickup = useCallback(
    async (sequenceNo: number, checklistItems: { description: string; isChecked: boolean }[]) => {
      if (!selectedOrder) return;
      setConfirmSubmitting(true);
      setConfirmError('');

      try {
        await pickupsApi.confirm({
          orderId: selectedOrder.id,
          sequenceNo,
          checklistItems,
        });
        setConfirmModalOpen(false);
        setSelectedOrder(null);
        refresh();
      } catch (err: unknown) {
        setConfirmError(err instanceof Error ? err.message : 'Pickup confirmation failed');
      } finally {
        setConfirmSubmitting(false);
      }
    },
    [selectedOrder, refresh],
  );

  // Columns definition using shared ColumnDef
  const columns: ColumnDef<PickupRow>[] = useMemo(
    () => [
      {
        id: 'sequenceNo',
        header: 'Seq #',
        accessorKey: 'sequenceNo',
        sortable: true,
        className: 'font-mono text-center w-16',
        cell: (row) => (
          <span className="font-mono font-bold text-xs bg-ink/5 px-2 py-1 rounded">
            #{row.sequenceNo}
          </span>
        ),
      },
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
            <p className="font-medium text-sm">{row.customerName}</p>
            <p className="text-xs text-muted-foreground">{row.customerEmail}</p>
          </div>
        ),
      },
      {
        id: 'items',
        header: 'Items',
        cell: (row) => (
          <div className="max-w-xs truncate">
            <p className="text-xs font-medium text-foreground">{row.lineItemsSummary}</p>
            <p className="text-[10px] text-muted-foreground font-mono">
              {row.lineItemsCount} item line{row.lineItemsCount !== 1 ? 's' : ''}
            </p>
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        sortable: true,
        cell: (row) => (
          <Badge
            variant={row.status === 'PICKED_UP' ? 'active' : 'warning'}
            className="text-[10px]"
          >
            {row.status === 'PICKED_UP' ? 'Picked Up' : 'Pending Pickup'}
          </Badge>
        ),
      },
      {
        id: 'handledBy',
        header: 'Admin',
        cell: (row) => (
          <span className="text-xs text-muted-foreground">
            {row.handledByAdmin !== '—' ? (
              <span className="flex items-center gap-1">
                <UserCheck className="w-3 h-3 text-emerald shrink-0" />
                {row.handledByAdmin}
              </span>
            ) : (
              '—'
            )}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        className: 'text-right',
        cell: (row) => (
          <div className="flex items-center justify-end gap-2">
            {row.status !== 'PICKED_UP' ? (
              <Button
                id={`confirm-pickup-btn-${row.id}`}
                size="sm"
                variant="emerald"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedOrder(row.rawOrder);
                  setConfirmError('');
                  setConfirmModalOpen(true);
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm Pickup
              </Button>
            ) : (
              <span className="text-[10px] font-mono text-emerald font-medium flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Confirmed {fmtDate(row.confirmedAt)}
              </span>
            )}
          </div>
        ),
      },
    ],
    [],
  );

  // Row mapping for DataTable
  const rows: PickupRow[] = useMemo(() => {
    return filteredOrders.map((o, idx) => {
      const summary = o.lines.map((l) => `${l.variant.product.name} (${l.quantity})`).join(', ');
      return {
        id: o.id,
        orderNo: o.orderNo,
        sequenceNo: o.pickup?.sequenceNo ?? idx + 1,
        customerName: `${o.customer.firstName} ${o.customer.lastName}`,
        customerEmail: o.customer.email,
        status: o.status,
        deliveryMethod: o.deliveryMethod,
        handledByAdmin: o.handledBy ? `${o.handledBy.firstName} ${o.handledBy.lastName}` : '—',
        lineItemsCount: o.lines.length,
        lineItemsSummary: summary,
        totalAmount: Number(o.totalAmount),
        confirmedAt: o.pickup?.confirmedAt ?? null,
        rawOrder: o,
      };
    });
  }, [filteredOrders]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      {/* Page Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Truck className="w-6 h-6 text-emerald" />
            Pickup Schedule & Dispatch
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage daily pickup dispatch sequence, execute checklist verifications, and record admin handovers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {optimizeError && <span className="text-xs text-crimson font-medium">{optimizeError}</span>}
          <Button
            variant="emerald"
            size="sm"
            onClick={handleOptimizeRoute}
            disabled={optimizeSubmitting || loading}
          >
            {optimizeSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
            Optimize Route
          </Button>
          <Button id="refresh-pickups" variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={Package}
          label="Total Scheduled"
          value={String(totalCount)}
          sub="orders in pickup workflow"
          accent="emerald"
        />
        <StatCard
          icon={Clock}
          label="Pending Handover"
          value={String(pendingCount)}
          sub="awaiting checklist verification"
          accent="violet"
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed Pickups"
          value={String(completedCount)}
          sub="dispatched to customer"
          accent="emerald"
        />
      </div>

      {/* Status Tabs */}
      <div className="flex items-center gap-1 border-b border-border pb-0 overflow-x-auto">
        {(
          [
            { key: 'PENDING', label: 'Pending Pickup', count: pendingCount },
            { key: 'PICKED_UP', label: 'Completed', count: completedCount },
            { key: 'ALL', label: 'All Orders', count: totalCount },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            id={`tab-pickup-${tab.key.toLowerCase()}`}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap
              ${
                activeTab === tab.key
                  ? 'border-ink text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
          >
            {tab.label}
            <span className={`ml-1.5 font-mono text-[10px] ${activeTab === tab.key ? 'text-foreground' : 'text-muted-foreground/60'}`}>
              ({tab.count})
            </span>
          </button>
        ))}
      </div>

      {/* Error Message */}
      {error && (
        <div className="surface p-4 text-sm text-crimson border-crimson/20 bg-crimson/5">{error}</div>
      )}

      {/* DataTable — Reused Phase 3 Shared Component */}
      <DataTable
        columns={columns}
        data={rows}
        isLoading={loading}
        searchKey="orderNo"
        searchPlaceholder="Search by order # or customer..."
        emptyMessage={
          activeTab === 'PENDING'
            ? 'No pending pickups. All scheduled orders have been dispatched!'
            : 'No pickup records found.'
        }
      />

      {/* Pickup Confirm Modal — Reused Phase 3 Shared Component */}
      {selectedOrder && (
        <Modal
          open={confirmModalOpen}
          onOpenChange={setConfirmModalOpen}
          title={`Confirm Pickup Handover — ${selectedOrder.orderNo}`}
          hideFooter
        >
          <ConfirmPickupModalForm
            order={selectedOrder}
            onConfirm={handleConfirmPickup}
            submitting={confirmSubmitting}
            error={confirmError}
          />
        </Modal>
      )}

      {/* Route Optimization Result Modal */}
      {routeResult && (
        <Modal
          open={routeModalOpen}
          onOpenChange={setRouteModalOpen}
          title="Optimized Dispatch Route"
          hideFooter
        >
          <div className="space-y-4">
            <div className="surface p-4 border border-emerald/20 bg-emerald/5">
              <p className="text-sm font-medium text-foreground">
                Nearest-neighbor route calculated for {routeResult.route.length} stops.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Sequence numbers have been automatically updated in the database.
              </p>
            </div>
            
            <div className="space-y-2">
              {routeResult.route.map((stop) => (
                <div key={stop.orderId} className="flex gap-4 p-3 border rounded-sm">
                  <div className="font-mono font-bold text-emerald text-lg w-8 pt-1">
                    #{stop.position}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <p className="font-medium text-sm">{stop.customer.firstName} {stop.customer.lastName}</p>
                      <Badge variant="outline" className="font-mono">{stop.orderNo}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stop.address?.line1}, {stop.address?.city}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-[10px] font-mono text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald" />
                        {stop.distanceFromPrevKm > 0
                          ? `+${stop.distanceFromPrevKm} km`
                          : 'Store Origin'}
                      </span>
                      <span>•</span>
                      <span className="truncate max-w-[150px]">{stop.firstProduct}</span>
                    </div>
                  </div>
                </div>
              ))}
              
              {routeResult.route.length === 0 && (
                <div className="text-center p-6 text-muted-foreground text-sm">
                  No shipping orders found to optimize.
                </div>
              )}
            </div>

            {routeResult.skipped.length > 0 && (
              <div className="mt-6 border-t pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Requires Manual Sequencing ({routeResult.skipped.length})
                </p>
                <div className="space-y-2">
                  {routeResult.skipped.map((s) => (
                    <div key={s.orderId} className="flex justify-between p-2 surface border rounded text-xs">
                      <span className="font-mono">{s.orderNo}</span>
                      <span className="text-crimson">{s.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
