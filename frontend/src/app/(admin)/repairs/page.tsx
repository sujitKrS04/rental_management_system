'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  Wrench, RefreshCw, AlertTriangle, CheckCircle2, Loader2,
  ClipboardCheck, ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { Modal } from '@/components/domain/Modal';
import { useApi } from '@/hooks/useApi';
import {
  repairsApi,
  type RepairableReturn,
  type RepairStatus,
  type UpdateRepairStatusInput,
} from '@/lib/adminApi';

// ── Types & Helpers ────────────────────────────────────────────────────────────

const STATUS_META: Record<RepairStatus, { label: string; variant: 'warning' | 'active' | 'destructive' | 'outline' }> = {
  NOT_REQUIRED: { label: 'Not Required', variant: 'outline' },
  PENDING:      { label: 'Pending',      variant: 'warning' },
  IN_PROGRESS:  { label: 'In Progress',  variant: 'warning' },
  COMPLETED:    { label: 'Completed',    variant: 'active' },
};


const NEXT_STATUS: Record<'PENDING' | 'IN_PROGRESS', 'IN_PROGRESS' | 'COMPLETED'> = {
  PENDING:     'IN_PROGRESS',
  IN_PROGRESS: 'COMPLETED',
};

function fmtDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── Update Modal ───────────────────────────────────────────────────────────────

function UpdateRepairModal({
  item,
  onConfirm,
  submitting,
  error,
}: {
  item: RepairableReturn;
  onConfirm: (input: UpdateRepairStatusInput) => Promise<void>;
  submitting: boolean;
  error: string;
}) {
  const nextStatus = NEXT_STATUS[item.repairStatus as 'PENDING' | 'IN_PROGRESS'];
  const [note, setNote] = useState('');

  return (
    <div className="space-y-4">
      {/* Context */}
      <div className="bg-muted/40 p-3.5 border border-border space-y-1.5 text-xs">
        <div className="flex justify-between">
          <span className="font-mono font-bold">{item.order.orderNo}</span>
          <Badge variant={STATUS_META[item.repairStatus].variant} className="text-[10px]">
            {STATUS_META[item.repairStatus].label}
          </Badge>
        </div>
        <p className="text-muted-foreground">
          Customer: <strong>{item.order.customer.firstName} {item.order.customer.lastName}</strong>
        </p>
        {item.damageDescription && (
          <p className="text-muted-foreground">Damage: <em>{item.damageDescription}</em></p>
        )}
      </div>

      {/* Transition arrow */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Badge variant={STATUS_META[item.repairStatus].variant} className="text-[10px]">
          {STATUS_META[item.repairStatus].label}
        </Badge>
        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40" />
        <Badge variant={STATUS_META[nextStatus].variant} className="text-[10px]">
          {STATUS_META[nextStatus].label}
        </Badge>
      </div>

      {/* Note */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-widest" htmlFor="repair-note">
          Progress Note <span className="normal-case font-normal">(optional)</span>
        </label>
        <textarea
          id="repair-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Screen replacement ordered, estimated 2 days..."
          className="w-full text-xs border border-border bg-card px-3 py-2 resize-none focus:outline-none focus:border-ink/30 font-mono"
        />
      </div>

      {/* Repair log history */}
      {item.repairLogs.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">History</p>
          <div className="border border-border divide-y divide-border/50 max-h-36 overflow-y-auto">
            {item.repairLogs.map((log) => (
              <div key={log.id} className="px-3 py-2 text-xs">
                <div className="flex items-center justify-between">
                  <Badge variant={STATUS_META[log.status].variant} className="text-[9px]">
                    {STATUS_META[log.status].label}
                  </Badge>
                  <span className="text-[10px] font-mono text-muted-foreground">{fmtDate(log.createdAt)}</span>
                </div>
                {log.note && <p className="text-muted-foreground mt-1 font-mono">{log.note}</p>}
                {log.updatedBy && (
                  <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                    by {log.updatedBy.firstName} {log.updatedBy.lastName}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-rust bg-rust/5 border border-rust/20 px-3 py-2">{error}</p>
      )}

      <Button
        id="update-repair-submit"
        className="w-full"
        variant="teal"
        disabled={submitting}
        onClick={() => onConfirm({ status: nextStatus, note: note.trim() || undefined })}
      >
        {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Updating…</> : <>
          <CheckCircle2 className="w-4 h-4" /> Advance to {STATUS_META[nextStatus].label}
        </>}
      </Button>
    </div>
  );
}

// ── Row type ──────────────────────────────────────────────────────────────────

interface RepairRow {
  id: string;
  orderNo: string;
  customerName: string;
  product: string;
  repairStatus: RepairStatus;
  damageReported: boolean;
  returnedOn: string | null;
  raw: RepairableReturn;
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function RepairsPage() {
  const [activeTab, setActiveTab] = useState<'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'ALL'>('PENDING');
  const { data, loading, error, refresh } = useApi(() => repairsApi.list().then((r) => r.data));

  const [selected, setSelected] = useState<RepairableReturn | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const filtered = useMemo(() => {
    if (!data) return [];
    if (activeTab === 'ALL') return data;
    return data.filter((r) => r.repairStatus === activeTab);
  }, [data, activeTab]);

  const counts = useMemo(() => ({
    PENDING:     data?.filter((r) => r.repairStatus === 'PENDING').length ?? 0,
    IN_PROGRESS: data?.filter((r) => r.repairStatus === 'IN_PROGRESS').length ?? 0,
    COMPLETED:   data?.filter((r) => r.repairStatus === 'COMPLETED').length ?? 0,
    ALL:         data?.length ?? 0,
  }), [data]);

  const handleUpdate = useCallback(async (input: UpdateRepairStatusInput) => {
    if (!selected) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await repairsApi.updateStatus(selected.id, input);
      setModalOpen(false);
      setSelected(null);
      refresh();
    } catch (e: unknown) {
      setSubmitError(e instanceof Error ? e.message : 'Update failed');
    } finally {
      setSubmitting(false);
    }
  }, [selected, refresh]);

  const columns: ColumnDef<RepairRow>[] = useMemo(() => [
    {
      id: 'order',
      header: 'Order',
      cell: (row) => (
        <span className="font-mono text-xs font-semibold">{row.orderNo}</span>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      cell: (row) => <span className="text-xs">{row.customerName}</span>,
    },
    {
      id: 'product',
      header: 'Product',
      cell: (row) => <span className="text-xs text-muted-foreground truncate max-w-[140px] block">{row.product}</span>,
    },
    {
      id: 'status',
      header: 'Repair Status',
      cell: (row) => (
        <Badge variant={STATUS_META[row.repairStatus].variant} className="text-[10px]">
          {STATUS_META[row.repairStatus].label}
        </Badge>
      ),
    },
    {
      id: 'damage',
      header: 'Damage',
      cell: (row) => (
        <span className={`text-xs ${row.damageReported ? 'text-rust' : 'text-muted-foreground'}`}>
          {row.damageReported ? 'Yes' : 'No'}
        </span>
      ),
    },
    {
      id: 'returned',
      header: 'Returned On',
      cell: (row) => <span className="text-xs font-mono text-muted-foreground">{fmtDate(row.returnedOn)}</span>,
    },
    {
      id: 'actions',
      header: '',
      className: 'text-right',
      cell: (row) => (
        row.repairStatus !== 'COMPLETED' ? (
          <Button
            id={`advance-repair-${row.id}`}
            size="sm"
            variant="teal"
            onClick={(e) => {
              e.stopPropagation();
              setSelected(row.raw);
              setSubmitError('');
              setModalOpen(true);
            }}
          >
            <ChevronRight className="w-3.5 h-3.5" />
            Advance
          </Button>
        ) : (
          <span className="text-[10px] font-mono text-teal flex items-center gap-1 justify-end">
            <CheckCircle2 className="w-3.5 h-3.5" /> Done
          </span>
        )
      ),
    },
  ], []);

  const rows: RepairRow[] = useMemo(() => filtered.map((r) => ({
    id: r.id,
    orderNo: r.order.orderNo,
    customerName: `${r.order.customer.firstName} ${r.order.customer.lastName}`,
    product: r.order.lines[0]?.variant?.product?.name ?? '—',
    repairStatus: r.repairStatus,
    damageReported: r.damageReported,
    returnedOn: r.actualReturnDate,
    raw: r,
  })), [filtered]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Wrench className="w-6 h-6 text-amber" />
            Repair Tracking
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track product repairs from inspection through completion.
          </p>
        </div>
        <Button id="refresh-repairs" variant="outline" size="sm" onClick={refresh}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Status tabs */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
        {([
          { key: 'PENDING',     label: 'Pending' },
          { key: 'IN_PROGRESS', label: 'In Progress' },
          { key: 'COMPLETED',   label: 'Completed' },
          { key: 'ALL',         label: 'All' },
        ] as const).map((tab) => (
          <button
            key={tab.key}
            id={`tab-repair-${tab.key.toLowerCase()}`}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap
              ${activeTab === tab.key
                ? 'border-ink text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
          >
            {tab.label}
            <span className={`ml-1.5 font-mono text-[10px] ${activeTab === tab.key ? 'text-foreground' : 'text-muted-foreground/60'}`}>
              ({counts[tab.key]})
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div className="surface p-4 text-sm text-rust border-rust/20 bg-rust/5 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Empty state */}
      {!loading && rows.length === 0 && !error && (
        <div className="surface p-12 text-center">
          <ClipboardCheck className="w-10 h-10 text-muted-foreground/20 mx-auto mb-3" />
          <p className="text-sm font-medium text-foreground">No repairs in this status</p>
          <p className="text-xs text-muted-foreground mt-1">
            {activeTab === 'COMPLETED'
              ? 'No completed repairs yet.'
              : 'Repairs appear here after a return inspection flags damage.'}
          </p>
        </div>
      )}

      <DataTable
        columns={columns}
        data={rows}
        isLoading={loading}
        searchKey="orderNo"
        searchPlaceholder="Search by order #..."
        emptyMessage="No repair records found."
      />

      {selected && (
        <Modal
          open={modalOpen}
          onOpenChange={setModalOpen}
          title={`Advance Repair — ${selected.order.orderNo}`}
          hideFooter
        >
          <UpdateRepairModal
            item={selected}
            onConfirm={handleUpdate}
            submitting={submitting}
            error={submitError}
          />
        </Modal>
      )}
    </div>
  );
}
