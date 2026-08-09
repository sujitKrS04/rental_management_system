'use client';

import { CreditCard, IndianRupee, CheckCircle2, Clock, AlertTriangle, XCircle, RotateCcw } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useApi } from '@/hooks/useApi';
import { portalProfileApi, type PortalPayment } from '@/lib/portalApi';

// ── Formatters ─────────────────────────────────────────────────────────────────

function fmtCurrency(v: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(v);
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

// ── Config maps ────────────────────────────────────────────────────────────────

const TYPE_LABEL: Record<string, string> = {
  RENTAL_PAYMENT:  'Rental Payment',
  SECURITY_DEPOSIT: 'Security Deposit',
};

const STATUS_CONFIG: Record<string, { icon: React.ElementType; className: string; label: string }> = {
  PAID:               { icon: CheckCircle2, className: 'text-emerald',             label: 'Paid' },
  PENDING:            { icon: Clock,        className: 'text-violet',            label: 'Pending' },
  REFUNDED:           { icon: RotateCcw,    className: 'text-emerald/70',          label: 'Refunded' },
  PARTIALLY_REFUNDED: { icon: RotateCcw,    className: 'text-violet',            label: 'Part. Refunded' },
  FAILED:             { icon: XCircle,      className: 'text-crimson',             label: 'Failed' },
};

// ── Summary bar ────────────────────────────────────────────────────────────────

function SummaryBar({ payments }: { payments: PortalPayment[] }) {
  const totalPaid = payments
    .filter((p) => p.status === 'PAID' && p.type === 'RENTAL_PAYMENT')
    .reduce((s, p) => s + Number(p.amount), 0);
  const depositHeld = payments
    .filter((p) => p.status === 'PAID' && p.type === 'SECURITY_DEPOSIT')
    .reduce((s, p) => s + Number(p.amount), 0);
  const pending = payments
    .filter((p) => p.status === 'PENDING')
    .reduce((s, p) => s + Number(p.amount), 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {[
        { label: 'Total Paid (Rentals)', value: fmtCurrency(totalPaid), color: 'text-emerald', icon: IndianRupee },
        { label: 'Security Deposits',    value: fmtCurrency(depositHeld), color: 'text-violet', icon: CreditCard },
        { label: 'Pending Payments',     value: fmtCurrency(pending),    color: pending > 0 ? 'text-crimson' : 'text-muted-foreground', icon: Clock },
      ].map(({ label, value, color, icon: Icon }) => (
        <div key={label} className="surface p-4 flex items-start gap-3">
          <div className={`w-8 h-8 bg-ink/5 flex items-center justify-center shrink-0 ${color}`}>
            <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">{label}</p>
            <p className={`font-mono font-bold text-lg tabular-nums mt-0.5 ${color}`}>{value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Payment row ────────────────────────────────────────────────────────────────

function PaymentRow({ payment }: { payment: PortalPayment }) {
  const status = STATUS_CONFIG[payment.status] ?? STATUS_CONFIG.PENDING;
  const StatusIcon = status.icon;

  return (
    <div className="flex items-center gap-4 py-3.5 border-b border-border/60 last:border-0">
      {/* Type icon */}
      <div className="w-8 h-8 bg-ink/5 flex items-center justify-center shrink-0">
        {payment.type === 'RENTAL_PAYMENT'
          ? <IndianRupee className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.5} />
          : <CreditCard className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.5} />
        }
      </div>

      {/* Main info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{TYPE_LABEL[payment.type] ?? payment.type}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="font-mono text-[10px] text-muted-foreground">{payment.order.orderNo}</span>
          <span className="text-muted-foreground/40">·</span>
          <span className="text-[10px] text-muted-foreground">{fmtDate(payment.createdAt)}</span>
        </div>
      </div>

      {/* Status */}
      <div className={`flex items-center gap-1 text-xs font-medium ${status.className}`}>
        <StatusIcon className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{status.label}</span>
      </div>

      {/* Amount */}
      <span className="font-mono text-sm font-semibold tabular-nums text-foreground w-24 text-right shrink-0">
        {fmtCurrency(Number(payment.amount))}
      </span>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MyPaymentsPage() {
  const { data: payments, loading, error } = useApi(
    () => portalProfileApi.getPayments().then((r) => r.data),
  );

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
          <CreditCard className="w-6 h-6 text-emerald" />
          My Payments
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Your rental payment history and security deposit status.
        </p>
      </div>

      {loading && (
        <div className="space-y-3 animate-pulse">
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => <div key={i} className="surface h-20 bg-muted/40" />)}
          </div>
          <div className="surface h-64 bg-muted/40" />
        </div>
      )}

      {error && (
        <div className="surface p-4 text-sm text-crimson border-crimson/20 bg-crimson/5 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {!loading && payments && (
        <>
          <SummaryBar payments={payments} />

          <div className="surface overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <h2 className="font-display text-sm font-semibold text-foreground">Transaction History</h2>
              <span className="text-[10px] font-mono text-muted-foreground">
                {payments.length} transaction{payments.length !== 1 ? 's' : ''}
              </span>
            </div>

            {payments.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={CreditCard}
                  title="No Payment Transactions"
                  description="Your rental payments and security deposit transactions will appear here once an order is placed."
                  action={{
                    label: "Browse Equipment Catalog",
                    href: "/catalog",
                  }}
                />
              </div>
            ) : (
              <div className="px-5">
                {payments.map((p, idx) => (
                  <div key={p.id} className={`animate-stagger stagger-${Math.min(idx + 1, 8)}`}>
                    <PaymentRow payment={p} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
