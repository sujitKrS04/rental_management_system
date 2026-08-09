'use client';

import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Printer, Package, Truck, Store,
  CalendarDays, Receipt, Shield,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OrderCard, fmtCurrency, fmtDate } from '@/components/portal/OrderCard';
import { useApi } from '@/hooks/useApi';
import { ordersApi } from '@/lib/portalApi';

// ── Invoice print view (hidden, printed via window.print) ────────────────────

function InvoicePrintView({ order }: { order: NonNullable<ReturnType<typeof useApi<unknown>>['data']> }) {
  // Cast to any for brevity — full type in portalApi.ts
  const o = order as Parameters<typeof OrderCard>[0]['order'] & {
    invoice: NonNullable<Parameters<typeof OrderCard>[0]['order']['invoice']>;
    shippingAddress?: { line1: string; city: string; state: string; postalCode: string } | null;
  };

  return (
    <div id="invoice-print-view" className="hidden print:block font-sans text-sm p-8 max-w-2xl mx-auto">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">INVOICE</h1>
          <p className="font-mono text-xs text-gray-500 mt-1">{o.invoice.invoiceNo}</p>
        </div>
        <div className="text-right text-xs text-gray-500">
          <p className="font-bold text-gray-900 text-base">Rental Management System</p>
          <p>Issued: {o.invoice.issuedAt ? fmtDate(o.invoice.issuedAt) : '—'}</p>
          <p>Order: {o.orderNo}</p>
        </div>
      </div>

      {o.shippingAddress && (
        <div className="mb-6 text-xs">
          <p className="font-semibold text-gray-700 mb-1">Ship to:</p>
          <p>{o.shippingAddress.line1}</p>
          <p>{o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.postalCode}</p>
        </div>
      )}

      <table className="w-full text-xs mb-6 border-collapse">
        <thead>
          <tr className="border-b-2 border-gray-200">
            <th className="text-left py-2 font-semibold">Product / SKU</th>
            <th className="text-center py-2 font-semibold">Period</th>
            <th className="text-center py-2 font-semibold">Qty</th>
            <th className="text-right py-2 font-semibold">Unit Price</th>
            <th className="text-right py-2 font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {o.lines.map((line) => (
            <tr key={line.id} className="border-b border-gray-100">
              <td className="py-2">
                <p className="font-medium">{line.variant.product.name}</p>
                <p className="text-gray-400 font-mono text-[10px]">{line.variant.sku}</p>
              </td>
              <td className="py-2 text-center text-gray-600">{line.rentalPeriod.name}</td>
              <td className="py-2 text-center">{line.quantity}</td>
              <td className="py-2 text-right tabular-nums">{fmtCurrency(line.unitPrice)}</td>
              <td className="py-2 text-right tabular-nums font-medium">{fmtCurrency(line.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-gray-200">
            <td colSpan={4} className="py-2 text-right text-gray-600">Subtotal</td>
            <td className="py-2 text-right tabular-nums">{fmtCurrency(o.invoice.subtotal)}</td>
          </tr>
          <tr>
            <td colSpan={4} className="py-1 text-right text-gray-600">GST (18%)</td>
            <td className="py-1 text-right tabular-nums">{fmtCurrency(o.invoice.taxAmount)}</td>
          </tr>
          <tr className="border-t-2 border-gray-900">
            <td colSpan={4} className="py-2 text-right font-bold">Total</td>
            <td className="py-2 text-right tabular-nums font-bold text-base">{fmtCurrency(o.invoice.totalAmount)}</td>
          </tr>
          {o.securityDeposit && (
            <tr>
              <td colSpan={4} className="pt-1 text-right text-gray-500 text-[11px]">Security Deposit (held)</td>
              <td className="pt-1 text-right tabular-nums text-gray-500 text-[11px]">{fmtCurrency(o.securityDeposit.amountHeld)}</td>
            </tr>
          )}
        </tfoot>
      </table>

      <p className="text-[10px] text-gray-400 text-center border-t pt-4">
        Thank you for renting with us. This invoice was generated automatically.
      </p>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const router = useRouter();

  const { data: order, loading, error } = useApi(
    () => ordersApi.myOrderById(orderId).then((r) => r.data),
    [orderId],
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 bg-muted animate-pulse" />
        <div className="h-28 bg-muted animate-pulse border border-border" />
        <div className="h-64 bg-muted animate-pulse border border-border" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">{error ?? 'Order not found.'}</p>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/my-orders')}>
          Back to Orders
        </Button>
      </div>
    );
  }

  return (
    <>
      {/* Print-only invoice view */}
      <InvoicePrintView order={order as Parameters<typeof InvoicePrintView>[0]['order']} />

      {/* Screen view */}
      <div className="print:hidden space-y-6">
        {/* Back nav */}
        <button
          onClick={() => router.push('/my-orders')}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Orders
        </button>

        {/* OrderCard — signature motif at the top */}
        <OrderCard order={order} />

        {/* Invoice download bar */}
        {order.invoice && (
          <div className="surface p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Receipt className="w-4 h-4 text-emerald shrink-0" />
              <div>
                <p className="text-sm font-medium">Invoice {order.invoice.invoiceNo}</p>
                <p className="text-[11px] text-muted-foreground font-mono">
                  Status: <span className="text-foreground">{order.invoice.status}</span>
                  {order.invoice.issuedAt && ` · Issued ${fmtDate(order.invoice.issuedAt)}`}
                </p>
              </div>
            </div>
            <Button
              id="download-invoice-btn"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Download
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Line items ── */}
          <div className="lg:col-span-2 space-y-4">
            <div className="surface p-5">
              <h2 className="font-display font-semibold mb-4 flex items-center gap-2">
                <Package className="w-4 h-4 text-emerald" />
                Rental Items
              </h2>
              <div className="divide-y divide-border">
                {order.lines.map((line) => (
                  <div key={line.id} className="py-3 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium text-sm">{line.variant.product.name}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">{line.variant.sku}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {line.rentalPeriod.name} · {line.quantity} unit{line.quantity > 1 ? 's' : ''}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        <CalendarDays className="w-3 h-3 inline mr-1" />
                        {fmtDate(line.startDate)} → {fmtDate(line.endDate)}
                      </p>
                      {/* Attribute values */}
                      {line.variant.attributeValues && line.variant.attributeValues.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {line.variant.attributeValues.map((av) => (
                            <Badge key={av.id} variant="outline" className="text-[10px]">
                              {av.attributeValue.attribute.name}: {av.attributeValue.value}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-display font-bold text-sm tabular-nums">{fmtCurrency(line.lineTotal)}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {fmtCurrency(line.unitPrice)} / period
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery info */}
            <div className="surface p-5">
              <h2 className="font-display font-semibold mb-3 flex items-center gap-2">
                {order.deliveryMethod === 'SHIPPING' ? (
                  <Truck className="w-4 h-4 text-emerald" />
                ) : (
                  <Store className="w-4 h-4 text-emerald" />
                )}
                Delivery
              </h2>
              <p className="text-sm">
                {order.deliveryMethod === 'SHIPPING' ? 'Shipped to address' : 'Store Pickup'}
              </p>
              {order.shippingAddress && (
                <p className="text-sm text-muted-foreground mt-1">
                  {order.shippingAddress.line1}, {order.shippingAddress.city},{' '}
                  {order.shippingAddress.state} {order.shippingAddress.postalCode}
                </p>
              )}
            </div>
          </div>

          {/* ── Payment summary ── */}
          <div className="lg:col-span-1 space-y-4">
            {/* Invoice totals */}
            {order.invoice && (
              <div className="surface p-5">
                <h2 className="font-display font-semibold mb-3 flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald" />
                  Invoice Totals
                </h2>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{fmtCurrency(order.invoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>GST (18%)</span>
                    <span className="tabular-nums">{fmtCurrency(order.invoice.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between font-display font-bold border-t border-dashed border-border pt-2 mt-2">
                    <span>Total Paid</span>
                    <span className="tabular-nums">{fmtCurrency(order.invoice.totalAmount)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Security deposit */}
            {order.securityDeposit && (
              <div className="surface p-5">
                <h2 className="font-display font-semibold mb-3 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald" />
                  Security Deposit
                </h2>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Amount held</span>
                  <span className="tabular-nums font-medium">{fmtCurrency(order.securityDeposit.amountHeld)}</span>
                </div>
                <Badge
                  variant={order.securityDeposit.status === 'REFUNDED' ? 'active' : 'warning'}
                  className="text-[10px]"
                >
                  {order.securityDeposit.status}
                </Badge>
                <p className="text-[10px] text-muted-foreground mt-2">
                  Refunded in full after successful on-time return.
                </p>
              </div>
            )}

            {/* Payments */}
            {order.payments.length > 0 && (
              <div className="surface p-5">
                <h2 className="font-display font-semibold mb-3">Payments</h2>
                <div className="space-y-2">
                  {order.payments.map((p, i) => (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-muted-foreground">
                        {p.type === 'RENTAL_PAYMENT' ? 'Rental' : 'Deposit'}
                      </span>
                      <span className="font-medium tabular-nums">
                        {fmtCurrency(p.amount)}
                        {' '}
                        <Badge variant={p.status === 'PAID' ? 'active' : 'muted'} className="text-[9px] ml-1">
                          {p.status}
                        </Badge>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
