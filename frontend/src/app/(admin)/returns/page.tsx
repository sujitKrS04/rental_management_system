'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  RotateCcw, RefreshCw, AlertTriangle, CheckCircle2, ClipboardCheck,
  Loader2, Clock, DollarSign, ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { Modal } from '@/components/domain/Modal';
import { FormField } from '@/components/domain/FormField';
import { Input } from '@/components/ui/input';
import { useApi } from '@/hooks/useApi';
import {
  returnsApi,
  barcodeApi,
  type ReturnableOrder,
  type LateFeeRule,
  type CreateReturnInput,
  type RepairStatus,
} from '@/lib/adminApi';
import { BarcodeScanner } from '@/components/domain/BarcodeScanner';

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}



function fmtCurrency(v: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);
}

// ── Stat Card ─────────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, accent = 'emerald' }: {
  icon: React.ElementType; label: string; value: string; accent?: 'emerald' | 'violet' | 'crimson';
}) {
  const c = { emerald: 'text-emerald', violet: 'text-violet', crimson: 'text-crimson' }[accent];
  return (
    <div className="surface p-4 flex items-start gap-3">
      <div className={`w-9 h-9 bg-ink/5 flex items-center justify-center shrink-0 ${c}`}>
        <Icon className="w-4 h-4" strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">{label}</p>
        <p className={`font-display font-bold text-xl tabular-nums mt-0.5 ${c}`}>{value}</p>
      </div>
    </div>
  );
}

// ── Deposit History Timeline ──────────────────────────────────────────────────

function DepositTimeline({ order }: { order: ReturnableOrder }) {
  const deposit = order.securityDeposit;
  if (!deposit) return null;
  const history = deposit.history;

  const actionColor: Record<string, string> = {
    HELD:     'bg-violet/20 text-violet',
    DEDUCTED: 'bg-crimson/20 text-crimson',
    REFUNDED: 'bg-emerald/20 text-emerald',
  };

  return (
    <div className="space-y-2">
      <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Deposit History</p>
      <div className="space-y-1.5">
        {history.map((entry, i) => (
          <div key={i} className="flex items-start gap-2.5 text-xs">
            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-sm shrink-0 ${actionColor[entry.action] ?? 'bg-muted text-muted-foreground'}`}>
              {entry.action}
            </span>
            <div className="flex-1">
              <span className="font-mono font-semibold">{fmtCurrency(Number(entry.amount))}</span>
              {entry.note && (
                <p className="text-muted-foreground text-[10px] mt-0.5">{entry.note}</p>
              )}
            </div>
            <span className="text-[10px] text-muted-foreground shrink-0">{fmtDate(entry.createdAt)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Step 1: Inspection Modal ──────────────────────────────────────────────────

interface InspectionFormProps {
  order: ReturnableOrder;
  onSubmit: (input: CreateReturnInput) => void;
  submitting: boolean;
  error: string;
}

function InspectionForm({ order, onSubmit, submitting, error }: InspectionFormProps) {
  // Default actualReturnDate to now
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString().slice(0, 16);

  const [actualReturnDate, setActualReturnDate] = useState(nowLocal);
  const [conditionNote, setConditionNote] = useState('');
  const [damageReported, setDamageReported] = useState(false);
  const [damageDescription, setDamageDescription] = useState('');
  const [missingNote, setMissingNote] = useState('');
  const [repairStatus, setRepairStatus] = useState<RepairStatus>('NOT_REQUIRED');

  // Compute isLate preview
  const latestEndDate = useMemo(() => {
    return order.lines.reduce<Date>((latest, l) => {
      const e = new Date(l.endDate);
      return e > latest ? e : latest;
    }, new Date(0));
  }, [order.lines]);

  const isLatePreview = actualReturnDate ? new Date(actualReturnDate) > latestEndDate : false;

  function handleSubmit() {
    onSubmit({
      orderId: order.id,
      actualReturnDate: new Date(actualReturnDate).toISOString(),
      conditionInspectionNote: conditionNote || undefined,
      damageReported,
      damageDescription: damageReported ? (damageDescription || undefined) : undefined,
      missingAccessoriesNote: missingNote || undefined,
      repairStatus,
    });
  }

  return (
    <div className="space-y-4">
      {/* Order Info Summary */}
      <div className="bg-muted/40 border border-border p-3.5 text-xs space-y-1">
        <p className="font-mono font-bold text-foreground">{order.orderNo}</p>
        <p className="text-muted-foreground">
          Customer: <strong>{order.customer.firstName} {order.customer.lastName}</strong>
        </p>
        <p className="text-muted-foreground">
          Scheduled Return: <strong>{fmtDate(order.lines[0]?.endDate ?? null)}</strong>
        </p>
        <div className="flex gap-3 pt-1">
          <span className="text-muted-foreground">Deposit Held:</span>
          <strong className="font-mono">{fmtCurrency(Number(order.securityDeposit?.amountHeld ?? 0))}</strong>
        </div>
      </div>

      {/* Late indicator */}
      {isLatePreview && (
        <div className="flex items-center gap-2 bg-violet/10 border border-violet/30 px-3 py-2 text-xs text-violet">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Return is <strong>LATE</strong> — late fees will be computed during settlement.</span>
        </div>
      )}

      <FormField label="Actual Return Date & Time" htmlFor="return-date" required>
        <Input
          id="return-date"
          type="datetime-local"
          value={actualReturnDate}
          onChange={(e) => setActualReturnDate(e.target.value)}
        />
      </FormField>

      <FormField label="Condition Inspection Notes" htmlFor="return-condition">
        <textarea
          id="return-condition"
          rows={2}
          className="w-full border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          placeholder="e.g. Minor surface scratches on body, fully functional"
          value={conditionNote}
          onChange={(e) => setConditionNote(e.target.value)}
        />
      </FormField>

      {/* Damage toggle */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            id="return-damage-reported"
            type="checkbox"
            checked={damageReported}
            onChange={(e) => setDamageReported(e.target.checked)}
            className="w-3.5 h-3.5 accent-crimson"
          />
          <span className="text-xs font-medium text-foreground">Damage reported</span>
          {damageReported && (
            <AlertTriangle className="w-3.5 h-3.5 text-crimson" />
          )}
        </label>
        {damageReported && (
          <FormField label="Damage Description" htmlFor="return-damage-desc">
            <textarea
              id="return-damage-desc"
              rows={2}
              className="w-full border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none border-crimson/40"
              placeholder="Describe the damage in detail"
              value={damageDescription}
              onChange={(e) => setDamageDescription(e.target.value)}
            />
          </FormField>
        )}
      </div>

      <FormField label="Missing Accessories" htmlFor="return-missing">
        <Input
          id="return-missing"
          placeholder="e.g. Power adapter missing, lens cap not returned"
          value={missingNote}
          onChange={(e) => setMissingNote(e.target.value)}
        />
      </FormField>

      <FormField label="Repair Status" htmlFor="return-repair">
        <select
          id="return-repair"
          className="w-full h-9 border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          value={repairStatus}
          onChange={(e) => setRepairStatus(e.target.value as RepairStatus)}
        >
          <option value="NOT_REQUIRED">Not Required</option>
          <option value="PENDING">Pending (needs repair)</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </FormField>

      {error && <p className="text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2">{error}</p>}

      <Button id="inspection-submit" className="w-full" disabled={submitting} onClick={handleSubmit}>
        {submitting
          ? <><Loader2 className="w-4 h-4 animate-spin" /> Recording…</>
          : <><ClipboardCheck className="w-4 h-4" /> Save Inspection Record</>
        }
      </Button>
    </div>
  );
}

// ── Step 2: Settle Deposit Modal ──────────────────────────────────────────────

interface SettleModalProps {
  order: ReturnableOrder;
  lateFeeRules: LateFeeRule[];
  onSettle: (lateFeeRuleId?: string) => void;
  submitting: boolean;
  error: string;
}

function SettleModal({ order, lateFeeRules, onSettle, submitting, error }: SettleModalProps) {
  const [selectedRuleId, setSelectedRuleId] = useState('');
  const deposit = order.securityDeposit!;
  const productReturn = order.productReturn!;
  const heldAmount = Number(deposit.amountHeld);
  const latestEndDate = order.lines.reduce<Date>((latest, l) => {
    const e = new Date(l.endDate); return e > latest ? e : latest;
  }, new Date(0));

  // Compute late fee preview for selected rule
  const lateFeePrev = useMemo(() => {
    if (!productReturn.isLate || !productReturn.actualReturnDate) return null;
    const rule = selectedRuleId
      ? lateFeeRules.find((r) => r.id === selectedRuleId)
      : lateFeeRules[0];
    if (!rule) return null;

    const diffMs = new Date(productReturn.actualReturnDate).getTime() - latestEndDate.getTime();
    const diffMinutes = diffMs / (1000 * 60);
    let totalUnits = 0;
    switch (rule.unit) {
      case 'HOURLY':  totalUnits = Math.ceil(diffMinutes / 60); break;
      case 'DAILY':   totalUnits = Math.ceil(diffMinutes / (60 * 24)); break;
      case 'WEEKLY':  totalUnits = Math.ceil(diffMinutes / (60 * 24 * 7)); break;
      case 'MONTHLY': totalUnits = Math.ceil(diffMinutes / (60 * 24 * 30)); break;
    }
    const billableUnits = Math.max(0, totalUnits - rule.gracePeriod);
    const calculatedAmount = billableUnits * Number(rule.ratePerUnit);
    const maxCap = rule.maxLateFee ? Number(rule.maxLateFee) : Infinity;
    const cappedAmount = Math.min(calculatedAmount, maxCap);
    const deducted = Math.min(cappedAmount, heldAmount);
    const refunded = Math.max(0, heldAmount - deducted);

    return { rule, billableUnits, calculatedAmount, cappedAmount, deducted, refunded };
  }, [selectedRuleId, lateFeeRules, productReturn, latestEndDate, heldAmount]);

  return (
    <div className="space-y-4">
      {/* Status banner */}
      <div className={`px-3.5 py-3 text-xs border flex items-start gap-2 ${
        productReturn.isLate
          ? 'bg-violet/10 border-violet/30 text-violet'
          : 'bg-emerald/10 border-emerald/30 text-emerald'
      }`}>
        {productReturn.isLate ? (
          <><Clock className="w-4 h-4 shrink-0 mt-0.5" /><span>This return is <strong>LATE</strong>. Late fees will be deducted from the security deposit before refund.</span></>
        ) : (
          <><CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /><span>On-time return. Full security deposit will be refunded.</span></>
        )}
      </div>

      {/* Order & deposit summary */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="surface p-3">
          <p className="text-muted-foreground text-[10px] uppercase tracking-widest mb-1">Deposit Held</p>
          <p className="font-display font-bold text-base tabular-nums text-foreground">{fmtCurrency(heldAmount)}</p>
        </div>
        <div className="surface p-3">
          <p className="text-muted-foreground text-[10px] uppercase tracking-widest mb-1">
            {productReturn.isLate ? 'Estimated Refund' : 'Full Refund'}
          </p>
          <p className={`font-display font-bold text-base tabular-nums ${productReturn.isLate ? 'text-violet' : 'text-emerald'}`}>
            {fmtCurrency(lateFeePrev ? lateFeePrev.refunded : heldAmount)}
          </p>
        </div>
      </div>

      {/* Late Fee Rule Selector */}
      {productReturn.isLate && lateFeeRules.length > 0 && (
        <FormField label="Late Fee Rule" htmlFor="settle-rule" hint="Override the default rule applied to this order">
          <select
            id="settle-rule"
            className="w-full h-9 border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            value={selectedRuleId}
            onChange={(e) => setSelectedRuleId(e.target.value)}
          >
            <option value="">— Use system default —</option>
            {lateFeeRules.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} (₹{Number(r.ratePerUnit)}/{r.unit.toLowerCase()}
                {r.gracePeriod > 0 ? `, ${r.gracePeriod} grace` : ''}
                {r.maxLateFee ? `, max ₹${Number(r.maxLateFee)}` : ''})
              </option>
            ))}
          </select>
        </FormField>
      )}

      {/* Late fee breakdown preview */}
      {productReturn.isLate && lateFeePrev && (
        <div className="border border-border bg-card p-3.5 text-xs space-y-2">
          <p className="font-medium uppercase tracking-widest text-[10px] text-muted-foreground">Computation Preview</p>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Billable {lateFeePrev.rule.unit.toLowerCase()} units:</span>
              <span className="font-mono font-semibold">{lateFeePrev.billableUnits}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Rate per unit:</span>
              <span className="font-mono">{fmtCurrency(Number(lateFeePrev.rule.ratePerUnit))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Calculated amount:</span>
              <span className="font-mono">{fmtCurrency(lateFeePrev.calculatedAmount)}</span>
            </div>
            {lateFeePrev.rule.maxLateFee && lateFeePrev.calculatedAmount > Number(lateFeePrev.rule.maxLateFee) && (
              <div className="flex justify-between text-violet">
                <span>Capped at max:</span>
                <span className="font-mono font-semibold">{fmtCurrency(lateFeePrev.cappedAmount)}</span>
              </div>
            )}
            <div className="border-t border-dashed border-border pt-2 mt-1 flex justify-between font-medium">
              <span className="text-crimson">Fee Deducted:</span>
              <span className="font-mono text-crimson">−{fmtCurrency(lateFeePrev.deducted)}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span className="text-emerald">Refunded to Customer:</span>
              <span className="font-mono text-emerald">{fmtCurrency(lateFeePrev.refunded)}</span>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground pt-1">
            * Invoice total will be updated by +{fmtCurrency(lateFeePrev.cappedAmount)} to reflect the late fee charge.
          </p>
        </div>
      )}

      {/* Deposit History */}
      <DepositTimeline order={order} />

      {error && <p className="text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2">{error}</p>}

      <Button
        id="settle-deposit-submit"
        className="w-full"
        disabled={submitting}
        onClick={() => onSettle(selectedRuleId || undefined)}
      >
        {submitting
          ? <><Loader2 className="w-4 h-4 animate-spin" /> Settling…</>
          : <><DollarSign className="w-4 h-4" /> Settle Deposit & Close Order</>
        }
      </Button>
    </div>
  );
}

// ── Row interface for DataTable ───────────────────────────────────────────────

interface ReturnRow {
  id: string;
  orderNo: string;
  customerName: string;
  customerEmail: string;
  status: ReturnableOrder['status'];
  scheduledReturn: string;
  latestEndDate: string | null;
  inspectionDone: boolean;
  depositStatus: string | null;
  lateFeeCharged: number;
  rawOrder: ReturnableOrder;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ReturnsPage() {
  const [activeTab, setActiveTab] = useState<'PENDING' | 'AWAITING_SETTLE' | 'SETTLED' | 'ALL'>('PENDING');

  const { data: orders, loading, error, refresh } = useApi(
    () => returnsApi.list().then((r) => r.data),
  );
  const { data: lateFeeRules } = useApi(
    () => returnsApi.lateFeeRules().then((r) => r.data),
  );

  const [selectedOrder, setSelectedOrder] = useState<ReturnableOrder | null>(null);
  const [inspectionOpen, setInspectionOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [inspectionSubmitting, setInspectionSubmitting] = useState(false);
  const [settleSubmitting, setSettleSubmitting] = useState(false);
  const [inspectionError, setInspectionError] = useState('');
  const [settleError, setSettleError] = useState('');

  // Scanner State
  const [showScanner, setShowScanner] = useState(false);
  const [scanError, setScanError] = useState('');

  async function handleScan(code: string) {
    setScanError('');
    try {
      const res = await barcodeApi.lookup(code);
      const sku = res.data.sku;
      
      const orderMatch = (orders ?? []).find((o) => 
        !o.productReturn && o.lines.some((l) => l.variant.sku === sku)
      );

      if (!orderMatch) {
        throw new Error(`No pending return found for item: ${sku}`);
      }

      setShowScanner(false);
      setSelectedOrder(orderMatch);
      setInspectionError('');
      setInspectionOpen(true);
    } catch (e: unknown) {
      setScanError(e instanceof Error ? e.message : 'Item lookup failed');
    }
  }

  // Derived counts
  const pendingInspection = useMemo(
    () => (orders ?? []).filter((o) => o.status === 'PICKED_UP' && !o.productReturn).length,
    [orders],
  );
  const awaitingSettle = useMemo(
    () => (orders ?? []).filter((o) => o.productReturn && o.securityDeposit?.status === 'HELD').length,
    [orders],
  );
  const settled = useMemo(
    () => (orders ?? []).filter((o) => o.securityDeposit && o.securityDeposit.status !== 'HELD').length,
    [orders],
  );

  const filtered = useMemo(() => {
    if (!orders) return [];
    switch (activeTab) {
      case 'PENDING':        return orders.filter((o) => o.status === 'PICKED_UP' && !o.productReturn);
      case 'AWAITING_SETTLE': return orders.filter((o) => !!o.productReturn && o.securityDeposit?.status === 'HELD');
      case 'SETTLED':        return orders.filter((o) => !!o.securityDeposit && o.securityDeposit.status !== 'HELD');
      default:               return orders;
    }
  }, [orders, activeTab]);

  const handleInspection = useCallback(async (input: CreateReturnInput) => {
    setInspectionSubmitting(true);
    setInspectionError('');
    try {
      await returnsApi.create(input);
      setInspectionOpen(false);
      setSelectedOrder(null);
      refresh();
    } catch (e: unknown) {
      setInspectionError(e instanceof Error ? e.message : 'Failed to save inspection.');
    } finally {
      setInspectionSubmitting(false);
    }
  }, [refresh]);

  const handleSettle = useCallback(async (lateFeeRuleId?: string) => {
    if (!selectedOrder?.productReturn) return;
    setSettleSubmitting(true);
    setSettleError('');
    try {
      const res = await returnsApi.settle(selectedOrder.productReturn.id, { lateFeeRuleId });
      setSettleOpen(false);
      setSelectedOrder(null);
      refresh();
      const { isLate, invoice } = res.data;
      alert(
        isLate
          ? `Late return settled. Late fee added to Invoice ${invoice.invoiceNo}. Refund issued for remaining deposit.`
          : `On-time return settled. Full deposit refunded.`,
      );
    } catch (e: unknown) {
      setSettleError(e instanceof Error ? e.message : 'Settlement failed.');
    } finally {
      setSettleSubmitting(false);
    }
  }, [selectedOrder, refresh]);

  const columns: ColumnDef<ReturnRow>[] = useMemo(() => [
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
      id: 'scheduled',
      header: 'Return Due',
      sortable: true,
      cell: (row) => fmtDate(row.latestEndDate),
    },
    {
      id: 'inspection',
      header: 'Inspection',
      cell: (row) => row.inspectionDone ? (
        <Badge variant="active" className="text-[10px]">
          <ClipboardCheck className="w-3 h-3 mr-1" />
          Done
        </Badge>
      ) : (
        <Badge variant="muted" className="text-[10px]">Pending</Badge>
      ),
    },
    {
      id: 'deposit',
      header: 'Deposit',
      cell: (row) => {
        if (!row.depositStatus) return <span className="text-muted-foreground text-xs">—</span>;
        const variant: Record<string, 'active' | 'warning' | 'destructive' | 'muted'> = {
          HELD: 'warning',
          REFUNDED: 'active',
          PARTIALLY_DEDUCTED: 'destructive',
        };
        return (
          <Badge variant={variant[row.depositStatus] ?? 'muted'} className="text-[10px]">
            {row.depositStatus.replace('_', ' ')}
          </Badge>
        );
      },
    },
    {
      id: 'lateFee',
      header: 'Late Fee',
      className: 'text-right font-mono',
      cell: (row) => row.lateFeeCharged > 0
        ? <span className="text-crimson font-semibold">{fmtCurrency(row.lateFeeCharged)}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      id: 'actions',
      header: '',
      className: 'text-right',
      cell: (row) => {
        const order = row.rawOrder;
        const hasInspection = !!order.productReturn;
        const depositSettled = order.securityDeposit?.status !== 'HELD';

        if (depositSettled) {
          return (
            <span className="text-[10px] font-mono text-emerald font-medium flex items-center justify-end gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Settled
            </span>
          );
        }

        return (
          <div className="flex items-center justify-end gap-2">
            {!hasInspection && (
              <Button
                id={`inspect-btn-${order.id}`}
                size="sm"
                variant="outline"
                onClick={(e) => { e.stopPropagation(); setSelectedOrder(order); setInspectionError(''); setInspectionOpen(true); }}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                Inspect
              </Button>
            )}
            {hasInspection && !depositSettled && (
              <Button
                id={`settle-btn-${order.id}`}
                size="sm"
                onClick={(e) => { e.stopPropagation(); setSelectedOrder(order); setSettleError(''); setSettleOpen(true); }}
              >
                <DollarSign className="w-3.5 h-3.5" />
                Settle Deposit
              </Button>
            )}
            {hasInspection && (
              <Badge variant={order.productReturn!.isLate ? 'destructive' : 'active'} className="text-[10px]">
                {order.productReturn!.isLate ? 'LATE' : 'ON-TIME'}
              </Badge>
            )}
          </div>
        );
      },
    },
  ], []);

  const rows: ReturnRow[] = useMemo(() => {
    return filtered.map((o) => {
      const latestEnd = o.lines.reduce<Date | null>((latest, l) => {
        const e = new Date(l.endDate);
        return !latest || e > latest ? e : latest;
      }, null);
      return {
        id: o.id,
        orderNo: o.orderNo,
        customerName: `${o.customer.firstName} ${o.customer.lastName}`,
        customerEmail: o.customer.email,
        status: o.status,
        scheduledReturn: latestEnd?.toISOString() ?? '',
        latestEndDate: latestEnd?.toISOString() ?? null,
        inspectionDone: !!o.productReturn,
        depositStatus: o.securityDeposit?.status ?? null,
        lateFeeCharged: o.lateFeeCharges.reduce((s, c) => s + Number(c.cappedAmount), 0),
        rawOrder: o,
      };
    });
  }, [filtered]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <RotateCcw className="w-6 h-6 text-emerald" />
            Returns & Deposit Settlement
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Inspect returned products and settle security deposits.
          </p>
        </div>
        <Button id="refresh-returns" variant="outline" size="sm" onClick={refresh}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={ClipboardCheck} label="Pending Inspection" value={String(pendingInspection)} accent="violet" />
        <StatCard icon={DollarSign} label="Awaiting Settlement" value={String(awaitingSettle)} accent="violet" />
        <StatCard icon={CheckCircle2} label="Fully Settled" value={String(settled)} accent="emerald" />
      </div>

      {/* Two-step flow explainer */}
      <div className="surface p-4 flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
        <span className="flex items-center gap-1.5 font-medium text-foreground">
          <span className="w-5 h-5 bg-ink text-background text-[10px] font-bold flex items-center justify-center rounded-sm">1</span>
          Inspect Returned Products
        </span>
        <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40" />
        <span className="flex items-center gap-1.5 font-medium text-foreground">
          <span className="w-5 h-5 bg-ink text-background text-[10px] font-bold flex items-center justify-center rounded-sm">2</span>
          Settle Security Deposit
        </span>
        <span className="text-muted-foreground/60 text-[10px] hidden sm:block ml-2">
          (On-time: full refund · Late: fee deducted, remainder refunded · Invoice updated automatically)
        </span>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
        {([
          { key: 'PENDING' as const,         label: 'Pending Inspection', count: pendingInspection },
          { key: 'AWAITING_SETTLE' as const,  label: 'Awaiting Settlement', count: awaitingSettle },
          { key: 'SETTLED' as const,          label: 'Settled', count: settled },
          { key: 'ALL' as const,              label: 'All Orders', count: orders?.length ?? 0 },
        ]).map((tab) => (
          <button
            key={tab.key}
            id={`tab-return-${tab.key.toLowerCase()}`}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap
              ${activeTab === tab.key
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

      {error && (
        <div className="surface p-4 text-sm text-crimson border-crimson/20 bg-crimson/5">{error}</div>
      )}

      {/* Scanner */}
      {!showScanner ? (
        <Button
          id="open-return-scanner"
          variant="outline"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => setShowScanner(true)}
        >
          Scan Item to Return
        </Button>
      ) : (
        <div className="surface p-4 max-w-md space-y-3">
          <BarcodeScanner onScan={handleScan} onClose={() => setShowScanner(false)} />
          {scanError && <p className="text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2">{scanError}</p>}
        </div>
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
            ? 'No pending inspections. All picked-up orders have been inspected.'
            : activeTab === 'AWAITING_SETTLE'
            ? 'No orders awaiting settlement.'
            : 'No return records found.'
        }
      />

      {/* Step 1: Inspection Modal — Reused Phase 3 Shared Component */}
      {selectedOrder && (
        <Modal
          open={inspectionOpen}
          onOpenChange={(open) => { setInspectionOpen(open); if (!open) setSelectedOrder(null); }}
          title={`Product Inspection — ${selectedOrder.orderNo}`}
          hideFooter
          size="lg"
        >
          <InspectionForm
            order={selectedOrder}
            onSubmit={handleInspection}
            submitting={inspectionSubmitting}
            error={inspectionError}
          />
        </Modal>
      )}

      {/* Step 2: Settle Deposit Modal — Reused Phase 3 Shared Component */}
      {selectedOrder && selectedOrder.productReturn && (
        <Modal
          open={settleOpen}
          onOpenChange={(open) => { setSettleOpen(open); if (!open) setSelectedOrder(null); }}
          title={`Settle Deposit — ${selectedOrder.orderNo}`}
          hideFooter
          size="lg"
        >
          <SettleModal
            order={selectedOrder}
            lateFeeRules={lateFeeRules ?? []}
            onSettle={handleSettle}
            submitting={settleSubmitting}
            error={settleError}
          />
        </Modal>
      )}
    </div>
  );
}
