'use client';

import { useState, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Plus, Trash2, Send, CheckCircle2, XCircle, Printer,
  Package, Loader2, AlertCircle, ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, type ColumnDef } from '@/components/domain/DataTable';
import { Modal } from '@/components/domain/Modal';
import { FormField } from '@/components/domain/FormField';
import { Input } from '@/components/ui/input';
import { useApi } from '@/hooks/useApi';
import {
  quotationsApi,
  type Quotation,
  type QuotationLine,
  type VariantForLine,
  type RentalPeriodOption,
  type QuotationStatus,
  type QuotationDeliveryMethod,
  type QuotationPaymentMethod,
} from '@/lib/adminApi';

// ── Formatters ────────────────────────────────────────────────────────────────

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const fmtCurrency = (v: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

const TAX_RATE = 0.18;

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_VARIANT: Record<QuotationStatus, 'muted' | 'warning' | 'active' | 'destructive'> = {
  DRAFT: 'muted', SENT: 'warning', CONFIRMED: 'active', CANCELLED: 'destructive',
};

// ── Date helper ───────────────────────────────────────────────────────────────

function addPeriods(start: Date, unit: string, duration: number, count: number): Date {
  const total = duration * count;
  const d = new Date(start);
  switch (unit) {
    case 'HOURLY':  d.setHours(d.getHours() + total); break;
    case 'DAILY':   d.setDate(d.getDate() + total); break;
    case 'WEEKLY':  d.setDate(d.getDate() + total * 7); break;
    case 'MONTHLY': d.setMonth(d.getMonth() + total); break;
  }
  return d;
}

// ── Print view ────────────────────────────────────────────────────────────────

function PrintView({ quotation }: { quotation: Quotation }) {
  const lines = quotation.lines;
  const subtotal = lines.reduce((s, l) => s + Number(l.lineTotal), 0);
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;

  return (
    <div id="quotation-print-view" className="hidden print:block font-sans text-sm p-8 max-w-2xl mx-auto">
      {/* Template header */}
      {quotation.template?.headerContent && (
        <div
          className="mb-6 pb-4 border-b text-xs text-gray-600"
          dangerouslySetInnerHTML={{ __html: quotation.template.headerContent }}
        />
      )}

      {/* Quotation meta */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold">QUOTATION</h1>
          <p className="font-mono text-xs text-gray-500 mt-1">{quotation.quotationNo}</p>
          {quotation.validUntil && (
            <p className="text-xs text-gray-500 mt-0.5">Valid until: {fmtDate(quotation.validUntil)}</p>
          )}
        </div>
        <div className="text-right text-xs text-gray-500">
          <p className="font-bold text-gray-900 text-base">Rental Management System</p>
          <p>Prepared by: {quotation.createdBy.firstName} {quotation.createdBy.lastName}</p>
          <p>Date: {fmtDate(quotation.createdAt)}</p>
        </div>
      </div>

      {/* Customer */}
      <div className="mb-5 text-xs">
        <p className="font-semibold text-gray-700 mb-1">Prepared for:</p>
        <p className="font-medium">{quotation.customer.firstName} {quotation.customer.lastName}</p>
        <p className="text-gray-500">{quotation.customer.email}</p>
      </div>

      {/* Lines table */}
      <table className="w-full text-xs mb-6 border-collapse">
        <thead>
          <tr className="border-b-2 border-gray-200">
            <th className="text-left py-2 font-semibold">Product / Variant</th>
            <th className="text-center py-2 font-semibold">Period</th>
            <th className="text-center py-2 font-semibold">Dates</th>
            <th className="text-center py-2 font-semibold">Qty</th>
            <th className="text-right py-2 font-semibold">Unit Price</th>
            <th className="text-right py-2 font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.id} className="border-b border-gray-100">
              <td className="py-2">
                <p className="font-medium">{l.variant.product.name}</p>
                <p className="text-gray-400 font-mono text-[10px]">{l.variant.sku}</p>
              </td>
              <td className="py-2 text-center text-gray-600">{l.rentalPeriod.name}</td>
              <td className="py-2 text-center text-gray-500">
                {fmtDate(l.startDate)} → {fmtDate(l.endDate)}
              </td>
              <td className="py-2 text-center">{l.quantity}</td>
              <td className="py-2 text-right tabular-nums">{fmtCurrency(Number(l.unitPrice))}</td>
              <td className="py-2 text-right tabular-nums font-medium">{fmtCurrency(Number(l.lineTotal))}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-gray-200">
            <td colSpan={5} className="py-2 text-right text-gray-600">Subtotal</td>
            <td className="py-2 text-right tabular-nums">{fmtCurrency(subtotal)}</td>
          </tr>
          <tr>
            <td colSpan={5} className="py-1 text-right text-gray-600">GST (18%)</td>
            <td className="py-1 text-right tabular-nums">{fmtCurrency(tax)}</td>
          </tr>
          <tr className="border-t-2 border-gray-900">
            <td colSpan={5} className="py-2 text-right font-bold">Estimated Total</td>
            <td className="py-2 text-right tabular-nums font-bold text-base">{fmtCurrency(subtotal + tax)}</td>
          </tr>
        </tfoot>
      </table>

      <p className="text-[10px] text-gray-400 text-center mt-2">
        * Final prices may vary. Security deposit will be collected at the time of rental.
      </p>

      {/* Template footer */}
      {quotation.template?.footerContent && (
        <div
          className="mt-6 pt-4 border-t text-xs text-gray-600"
          dangerouslySetInnerHTML={{ __html: quotation.template.footerContent }}
        />
      )}
    </div>
  );
}

// ── Add Line Modal form ───────────────────────────────────────────────────────

interface AddLineFormProps {
  variants: VariantForLine[];
  periods: RentalPeriodOption[];
  onSubmit: (data: {
    variantId: string; rentalPeriodId: string; quantity: number;
    unitPrice: number; startDate: string; endDate: string;
  }) => void;
  submitting: boolean;
  error: string;
}

function AddLineForm({ variants, periods, onSubmit, submitting, error }: AddLineFormProps) {
  const [variantId, setVariantId] = useState('');
  const [periodId, setPeriodId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [numPeriods, setNumPeriods] = useState(1);

  const selectedPeriod = periods.find((p) => p.id === periodId);
  const endDate = useMemo(() => {
    if (!selectedPeriod || !startDate) return '';
    return addPeriods(new Date(startDate), selectedPeriod.unit, selectedPeriod.duration, numPeriods)
      .toISOString().slice(0, 10);
  }, [selectedPeriod, startDate, numPeriods]);

  function handleSubmit() {
    if (!variantId || !periodId || !unitPrice || !startDate || !endDate) return;
    onSubmit({ variantId, rentalPeriodId: periodId, quantity, unitPrice: Number(unitPrice), startDate: new Date(startDate).toISOString(), endDate: new Date(endDate).toISOString() });
  }

  const canSubmit = variantId && periodId && unitPrice && startDate && endDate && Number(unitPrice) > 0;

  return (
    <div className="space-y-4">
      <FormField label="Product Variant" htmlFor="line-variant" required>
        <select
          id="line-variant"
          className="w-full h-9 border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          value={variantId}
          onChange={(e) => setVariantId(e.target.value)}
        >
          <option value="">— Select variant —</option>
          {variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.product.name} — {v.sku} (stock: {v.stockQuantity})
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Rental Period" htmlFor="line-period" required>
        <select
          id="line-period"
          className="w-full h-9 border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          value={periodId}
          onChange={(e) => setPeriodId(e.target.value)}
        >
          <option value="">— Select period —</option>
          {periods.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.duration} {p.unit.toLowerCase()})
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Quantity" htmlFor="line-qty" required>
          <Input id="line-qty" type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
        </FormField>
        <FormField label="Unit Price (₹)" htmlFor="line-price" required>
          <Input id="line-price" type="number" min={0.01} step={0.01} value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="0.00" className="font-mono" />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Start Date" htmlFor="line-start" required>
          <Input id="line-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </FormField>
        <FormField label="No. of Periods" htmlFor="line-periods">
          <Input id="line-periods" type="number" min={1} value={numPeriods} onChange={(e) => setNumPeriods(Number(e.target.value))} />
        </FormField>
      </div>

      {endDate && (
        <p className="text-xs text-muted-foreground">
          Return by: <strong>{fmtDate(endDate)}</strong>
          {' '}·{' '}
          Line total: <strong>{fmtCurrency(Number(unitPrice || 0) * quantity)}</strong>
        </p>
      )}

      {error && (
        <p className="text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2">{error}</p>
      )}

      <Button
        id="add-line-submit"
        className="w-full"
        disabled={!canSubmit || submitting}
        onClick={handleSubmit}
      >
        {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Adding…</> : 'Add Line'}
      </Button>
    </div>
  );
}

// ── Confirm Modal form ────────────────────────────────────────────────────────

interface ConfirmFormProps {
  onSubmit: (data: { paymentMethod: QuotationPaymentMethod; deliveryMethod: QuotationDeliveryMethod; shippingAddress?: Record<string, string> }) => void;
  submitting: boolean;
  error: string;
}

function ConfirmForm({ onSubmit, submitting, error }: ConfirmFormProps) {
  const [paymentMethod, setPaymentMethod] = useState<QuotationPaymentMethod>('cash');
  const [deliveryMethod, setDeliveryMethod] = useState<QuotationDeliveryMethod>('STORE_PICKUP');
  const [addr, setAddr] = useState({ line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', phone: '' });

  function handleSubmit() {
    const shipping = deliveryMethod === 'SHIPPING' ? addr : undefined;
    onSubmit({ paymentMethod, deliveryMethod, shippingAddress: shipping });
  }

  const a = (f: string) => (e: React.ChangeEvent<HTMLInputElement>) => setAddr((x) => ({ ...x, [f]: e.target.value }));

  const canSubmit = deliveryMethod === 'STORE_PICKUP' || (addr.line1 && addr.city && addr.state && addr.postalCode && addr.phone);

  return (
    <div className="space-y-4">
      <div className="bg-violet/10 border border-violet/30 p-3 text-xs text-violet rounded">
        <AlertCircle className="inline w-3.5 h-3.5 mr-1" />
        This will create a RentalOrder from the quotation and collect payment. This action cannot be undone.
      </div>

      <FormField label="Payment Method" htmlFor="confirm-payment" required>
        <select
          id="confirm-payment"
          className="w-full h-9 border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value as QuotationPaymentMethod)}
        >
          <option value="cash">Cash</option>
          <option value="card">Card / POS</option>
          <option value="upi">UPI</option>
          <option value="bank_transfer">Bank Transfer</option>
        </select>
      </FormField>

      <FormField label="Delivery Method" htmlFor="confirm-delivery" required>
        <div className="grid grid-cols-2 gap-2">
          {(['STORE_PICKUP', 'SHIPPING'] as const).map((m) => (
            <button
              key={m}
              id={`delivery-${m.toLowerCase()}`}
              onClick={() => setDeliveryMethod(m)}
              className={`px-3 py-2 text-xs border transition-all
                ${deliveryMethod === m ? 'border-emerald bg-emerald/5 text-foreground font-medium' : 'border-border text-muted-foreground hover:border-ink/30'}`}
            >
              {m === 'STORE_PICKUP' ? 'Store Pickup' : 'Delivery'}
            </button>
          ))}
        </div>
      </FormField>

      {deliveryMethod === 'SHIPPING' && (
        <div className="space-y-3">
          <FormField label="Address Line 1" htmlFor="ca-l1" required><Input id="ca-l1" value={addr.line1} onChange={a('line1')} /></FormField>
          <FormField label="Address Line 2" htmlFor="ca-l2"><Input id="ca-l2" value={addr.line2} onChange={a('line2')} /></FormField>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="City" htmlFor="ca-city" required><Input id="ca-city" value={addr.city} onChange={a('city')} /></FormField>
            <FormField label="State" htmlFor="ca-state" required><Input id="ca-state" value={addr.state} onChange={a('state')} /></FormField>
            <FormField label="Postal Code" htmlFor="ca-pin" required><Input id="ca-pin" value={addr.postalCode} onChange={a('postalCode')} /></FormField>
            <FormField label="Phone" htmlFor="ca-phone" required><Input id="ca-phone" value={addr.phone} onChange={a('phone')} type="tel" /></FormField>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2">{error}</p>}

      <Button id="confirm-order-submit" className="w-full" disabled={!canSubmit || submitting} onClick={handleSubmit}>
        {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing…</> : <><CheckCircle2 className="w-4 h-4" /> Confirm & Create Order</>}
      </Button>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: quotation, loading, error, refresh } = useApi(
    () => quotationsApi.getById(id).then((r) => r.data),
    [id],
  );

  const { data: variants } = useApi(() => quotationsApi.variants().then((r) => r.data));
  const { data: periods } = useApi(() => quotationsApi.rentalPeriods().then((r) => r.data));

  // Modal state
  const [addLineOpen, setAddLineOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [addLineErr, setAddLineErr] = useState('');
  const [addLineSubmitting, setAddLineSubmitting] = useState(false);
  const [confirmErr, setConfirmErr] = useState('');
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);

  // Action handlers
  const handleAddLine = useCallback(async (data: Parameters<AddLineFormProps['onSubmit']>[0]) => {
    setAddLineSubmitting(true);
    setAddLineErr('');
    try {
      await quotationsApi.addLine(id, data);
      setAddLineOpen(false);
      refresh();
    } catch (e: unknown) {
      setAddLineErr(e instanceof Error ? e.message : 'Failed to add line.');
    } finally {
      setAddLineSubmitting(false);
    }
  }, [id, refresh]);

  const handleRemoveLine = useCallback(async (lineId: string) => {
    if (!confirm('Remove this line?')) return;
    try {
      await quotationsApi.removeLine(id, lineId);
      refresh();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Failed to remove line.');
    }
  }, [id, refresh]);

  const handleSend = useCallback(async () => {
    try { await quotationsApi.send(id); refresh(); }
    catch (e: unknown) { alert(e instanceof Error ? e.message : 'Failed to send.'); }
  }, [id, refresh]);

  const handleCancel = useCallback(async () => {
    if (!confirm('Cancel this quotation?')) return;
    try { await quotationsApi.cancel(id); refresh(); }
    catch (e: unknown) { alert(e instanceof Error ? e.message : 'Failed to cancel.'); }
  }, [id, refresh]);

  const handleConfirm = useCallback(async (data: Parameters<ConfirmFormProps['onSubmit']>[0]) => {
    setConfirmSubmitting(true);
    setConfirmErr('');
    try {
      const res = await quotationsApi.confirm(id, data as Parameters<typeof quotationsApi.confirm>[1]);
      setConfirmOpen(false);
      alert(`Order ${res.data.orderNo} created! Invoice: ${res.data.invoiceNo}`);
      refresh();
    } catch (e: unknown) {
      setConfirmErr(e instanceof Error ? e.message : 'Confirmation failed.');
    } finally {
      setConfirmSubmitting(false);
    }
  }, [id, refresh]);

  // Table data definition
  interface LineRow {
    id: string;
    productName: string;
    sku: string;
    periodName: string;
    startDate: string;
    endDate: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    rawLine: QuotationLine;
  }

  const lineColumns: ColumnDef<LineRow>[] = useMemo(() => [
    {
      id: 'product',
      header: 'Product / SKU',
      cell: (row) => (
        <div>
          <p className="font-medium text-sm">{row.productName}</p>
          <p className="font-mono text-[10px] text-muted-foreground">{row.sku}</p>
        </div>
      ),
    },
    {
      id: 'period',
      header: 'Period',
      accessorKey: 'periodName',
    },
    {
      id: 'dates',
      header: 'Dates',
      cell: (row) => `${fmtDate(row.startDate)} → ${fmtDate(row.endDate)}`,
    },
    {
      id: 'qty',
      header: 'Qty',
      accessorKey: 'quantity',
      className: 'text-center',
    },
    {
      id: 'unitPrice',
      header: 'Unit Price',
      className: 'text-right font-mono',
      cell: (row) => fmtCurrency(row.unitPrice),
    },
    {
      id: 'lineTotal',
      header: 'Total',
      className: 'text-right font-mono font-semibold',
      cell: (row) => fmtCurrency(row.lineTotal),
    },
    {
      id: 'actions',
      header: '',
      cell: (row) => quotation?.status !== 'CONFIRMED' && quotation?.status !== 'CANCELLED' ? (
        <button
          id={`remove-line-${row.id}`}
          className="text-crimson/50 hover:text-crimson transition-colors p-1"
          onClick={(e) => { e.stopPropagation(); handleRemoveLine(row.id); }}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      ) : null,
    },
  ], [quotation?.status, handleRemoveLine]);

  const lineRows: LineRow[] = useMemo(() => {
    return (quotation?.lines ?? []).map((l: QuotationLine) => ({
      id: l.id,
      productName: l.variant.product.name,
      sku: l.variant.sku,
      periodName: l.rentalPeriod.name,
      startDate: l.startDate,
      endDate: l.endDate,
      quantity: l.quantity,
      unitPrice: Number(l.unitPrice),
      lineTotal: Number(l.lineTotal),
      rawLine: l,
    }));
  }, [quotation?.lines]);

  // Subtotals
  const subtotal = (quotation?.lines ?? []).reduce((s, l) => s + Number(l.lineTotal), 0);
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;

  const isEditable = quotation?.status === 'DRAFT' || quotation?.status === 'SENT';
  const canConfirm = (quotation?.status === 'SENT' || quotation?.status === 'DRAFT') && (quotation?.lines?.length ?? 0) > 0;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 bg-muted animate-pulse" />
        <div className="h-32 bg-muted animate-pulse border border-border" />
        <div className="h-64 bg-muted animate-pulse border border-border" />
      </div>
    );
  }

  if (error || !quotation) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">{error ?? 'Quotation not found.'}</p>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/quotations')}>Back</Button>
      </div>
    );
  }

  return (
    <>
      {/* Print-only view */}
      <PrintView quotation={quotation} />

      <div className="print:hidden space-y-6">
        {/* Back nav */}
        <button
          onClick={() => router.push('/quotations')}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Quotations
        </button>

        {/* Header bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display text-xl font-semibold font-mono">{quotation.quotationNo}</h1>
              <Badge variant={STATUS_VARIANT[quotation.status]}>{quotation.status}</Badge>
              {quotation.rentalOrder && (
                <Badge variant="active" className="text-[10px]">
                  → {quotation.rentalOrder.orderNo}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {quotation.customer.firstName} {quotation.customer.lastName} · {quotation.customer.email}
              {quotation.validUntil && ` · Valid until ${fmtDate(quotation.validUntil)}`}
            </p>
            {quotation.template && (
              <p className="text-xs text-muted-foreground/60 mt-0.5">Template: {quotation.template.name}</p>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button id="print-quotation-btn" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </Button>
            {quotation.status === 'DRAFT' && (
              <Button id="send-quotation-btn" variant="outline" size="sm" onClick={handleSend} disabled={(quotation.lines?.length ?? 0) === 0}>
                <Send className="w-3.5 h-3.5" />
                Send
              </Button>
            )}
            {canConfirm && (
              <Button id="confirm-quotation-btn" onClick={() => setConfirmOpen(true)}>
                <CheckCircle2 className="w-4 h-4" />
                Confirm Order
              </Button>
            )}
            {isEditable && (
              <Button id="cancel-quotation-btn" variant="ghost" size="sm" className="text-crimson hover:bg-crimson/10 hover:text-crimson" onClick={handleCancel}>
                <XCircle className="w-3.5 h-3.5" />
                Cancel
              </Button>
            )}
          </div>
        </div>

        {/* Lines section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald" />
              Rental Lines
            </h2>
            {isEditable && (
              <Button
                id="add-line-btn"
                size="sm"
                variant="outline"
                onClick={() => { setAddLineErr(''); setAddLineOpen(true); }}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Line
              </Button>
            )}
          </div>

          {/* DataTable — reused Phase 3 shared component */}
          <DataTable
            columns={lineColumns}
            data={lineRows}
            emptyMessage="No lines yet. Click 'Add Line' to begin."
          />

          {/* Totals */}
          {lineRows.length > 0 && (
            <div className="surface p-4 ml-auto max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="tabular-nums">{fmtCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>GST (18%)</span>
                <span className="tabular-nums">{fmtCurrency(tax)}</span>
              </div>
              <div className="flex justify-between font-display font-bold border-t border-dashed border-border pt-2 mt-1">
                <span>Est. Total</span>
                <span className="tabular-nums">{fmtCurrency(subtotal + tax)}</span>
              </div>
              <p className="text-[10px] text-muted-foreground">+ security deposit at confirmation</p>
            </div>
          )}
        </div>

        {/* Template preview card (if template selected) */}
        {quotation.template && (
          <div className="surface p-5 space-y-3">
            <h2 className="font-display font-semibold text-sm">Template Preview</h2>
            {quotation.template.headerContent && (
              <div>
                <p className="text-[10px] font-mono uppercase text-muted-foreground mb-1">Header</p>
                <div
                  className="text-xs text-muted-foreground border border-border p-3 bg-muted/20 prose-xs max-h-24 overflow-hidden"
                  dangerouslySetInnerHTML={{ __html: quotation.template.headerContent }}
                />
              </div>
            )}
            {quotation.template.footerContent && (
              <div>
                <p className="text-[10px] font-mono uppercase text-muted-foreground mb-1">Footer</p>
                <div
                  className="text-xs text-muted-foreground border border-border p-3 bg-muted/20 prose-xs max-h-24 overflow-hidden"
                  dangerouslySetInnerHTML={{ __html: quotation.template.footerContent }}
                />
              </div>
            )}
          </div>
        )}

        {/* Linked order */}
        {quotation.rentalOrder && (
          <div className="surface p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Linked Rental Order</p>
              <p className="font-mono text-xs text-muted-foreground">{quotation.rentalOrder.orderNo} · {quotation.rentalOrder.status}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Add Line Modal — reused Phase 3 shared component */}
      <Modal
        open={addLineOpen}
        onOpenChange={setAddLineOpen}
        title="Add Rental Line"
        hideFooter
      >
        <AddLineForm
          variants={variants ?? []}
          periods={periods ?? []}
          onSubmit={handleAddLine}
          submitting={addLineSubmitting}
          error={addLineErr}
        />
      </Modal>

      {/* Confirm Order Modal — reused Phase 3 shared component */}
      <Modal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm Order"
        hideFooter
      >
        <ConfirmForm
          onSubmit={handleConfirm}
          submitting={confirmSubmitting}
          error={confirmErr}
        />
      </Modal>
    </>
  );
}
