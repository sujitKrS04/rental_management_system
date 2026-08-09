'use client';

/**
 * OrderCard — the claim-ticket motif.
 *
 * Visual anatomy (left → right):
 *   ┌──┊::┊──────────────────────────────────┊::┊──────────┐
 *   │  ┊  ┊  Product names · SKU · Dates     ┊  ┊ Total   │
 *   │  ┊  ┊  Status badge · Delivery method  ┊  ┊ Deposit │
 *   │  ┊  ┊  Invoice number                  ┊  ┊         │
 *   └──┊::┊──────────────────────────────────┊::┊──────────┘
 *   Left strip = vertical order no (mono, ink bg)
 *   Perforations = dashed dots on inner edges
 *   Right stub = amounts (muted bg)
 *
 * Reused across: portal my-orders, portal dashboard, admin order views.
 *
 * `compact` prop → narrower card for dashboard tiles.
 * `onClick` → makes the whole card a clickable link (wraps in button).
 */

import React from 'react';
import {
  CalendarDays,
  Truck,
  Store,
  Clock,
  CheckCircle2,
  XCircle,
  PackageCheck,
  RotateCcw,
  AlertCircle,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Order, RentalOrderStatus } from '@/lib/portalApi';

// ── Formatters ────────────────────────────────────────────────────────────────

export function fmtCurrency(val: number | string) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(val));
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// ── Status config ─────────────────────────────────────────────────────────────

interface StatusConfig {
  label: string;
  icon: React.ElementType;
  className: string;
}

const STATUS_MAP: Record<RentalOrderStatus, StatusConfig> = {
  CONFIRMED: {
    label: 'Confirmed',
    icon: CheckCircle2,
    className: 'bg-violet/15 text-violet border-violet/30',
  },
  INVOICED: {
    label: 'Invoiced',
    icon: PackageCheck,
    className: 'bg-emerald/10 text-emerald border-emerald/30',
  },
  PICKED_UP: {
    label: 'Active',
    icon: Clock,
    className: 'bg-emerald/15 text-emerald border-emerald/40',
  },
  RETURNED: {
    label: 'Returned',
    icon: RotateCcw,
    className: 'bg-muted text-muted-foreground border-border',
  },
  LATE_RETURNED: {
    label: 'Late Return',
    icon: AlertCircle,
    className: 'bg-crimson/10 text-crimson border-crimson/30',
  },
  CANCELLED: {
    label: 'Cancelled',
    icon: XCircle,
    className: 'bg-muted text-muted-foreground/50 border-border',
  },
};

// ── Perforation strip ─────────────────────────────────────────────────────────

function Perf({ count = 10 }: { count?: number }) {
  return (
    <div className="flex flex-col items-center justify-between py-3 px-[3px] shrink-0">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="w-[5px] h-[5px] rounded-full bg-border" />
      ))}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export interface OrderCardProps {
  order: Order;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
}

export function OrderCard({ order, compact = false, onClick, className }: OrderCardProps) {
  const status = STATUS_MAP[order.status] ?? STATUS_MAP.CONFIRMED;
  const StatusIcon = status.icon;

  const productNames = Array.from(
    new Set(order.lines.map((l) => l.variant.product.name)),
  );
  const firstLine = order.lines[0];

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      id={`order-card-${order.id}`}
      onClick={onClick}
      className={cn(
        'group flex w-full text-left border border-border bg-card overflow-hidden',
        'transition-all duration-200',
        onClick && 'card-interactive hover:border-ink/30 cursor-pointer',
        className,
      )}
    >
      {/* ── Left strip — vertical order no ── */}
      <div className="w-9 bg-ink shrink-0 flex items-center justify-center relative">
        <span
          className="font-mono text-[8px] text-paper/50 tracking-[0.18em] font-medium select-none"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          {order.orderNo}
        </span>
        {/* Active-rental pulse */}
        {order.status === 'PICKED_UP' && (
          <span className="absolute top-2 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald animate-pulse" />
        )}
      </div>

      {/* Left perforation */}
      <Perf count={compact ? 7 : 10} />

      {/* ── Main content ── */}
      <div className={cn('flex-1 min-w-0', compact ? 'p-3' : 'p-4')}>
        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className={cn(
              'font-display font-semibold leading-tight truncate',
              compact ? 'text-sm' : 'text-base',
            )}>
              {productNames.slice(0, 2).join(' + ')}
              {productNames.length > 2 && (
                <span className="text-muted-foreground font-normal">
                  {' '}+{productNames.length - 2} more
                </span>
              )}
            </h3>
            {firstLine && (
              <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
                {firstLine.variant.sku}
                {order.lines.length > 1 && ` + ${order.lines.length - 1} variant${order.lines.length > 2 ? 's' : ''}`}
              </p>
            )}
          </div>

          {/* Status chip */}
          <div
            className={cn(
              'flex items-center gap-1 border text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 shrink-0 transition-all duration-300 ease-in-out motion-reduce:transition-none',
              status.className,
            )}
          >
            <StatusIcon className="w-3 h-3" />
            {status.label}
          </div>
        </div>

        {/* Date + delivery row */}
        {firstLine && (
          <div className={cn(
            'flex items-center flex-wrap gap-3 text-xs text-muted-foreground',
            compact ? 'mt-2' : 'mt-3',
          )}>
            <span className="flex items-center gap-1">
              <CalendarDays className="w-3 h-3 shrink-0" />
              {fmtDate(firstLine.startDate)}
              {' → '}
              {fmtDate(firstLine.endDate)}
            </span>
            <span className="flex items-center gap-1">
              {order.deliveryMethod === 'SHIPPING' ? (
                <Truck className="w-3 h-3 shrink-0" />
              ) : (
                <Store className="w-3 h-3 shrink-0" />
              )}
              {order.deliveryMethod === 'SHIPPING' ? 'Delivery' : 'Store Pickup'}
            </span>
          </div>
        )}

        {/* Invoice number */}
        {order.invoice && !compact && (
          <p className="mt-2 font-mono text-[10px] text-muted-foreground/60">
            {order.invoice.invoiceNo}
          </p>
        )}
      </div>

      {/* Right perforation */}
      <Perf count={compact ? 7 : 10} />

      {/* ── Right stub — amounts ── */}
      <div
        className={cn(
          'shrink-0 bg-muted/40 border-l border-dashed border-border flex flex-col items-center justify-center gap-1',
          compact ? 'w-24 p-2' : 'w-28 p-3',
        )}
      >
        <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground">
          Rental
        </span>
        <span className={cn('font-display font-bold tabular-nums text-foreground', compact ? 'text-sm' : 'text-base')}>
          {fmtCurrency(order.totalAmount)}
        </span>

        {order.securityDeposit && (
          <>
            <div className="w-full border-t border-dashed border-border/60 my-0.5" />
            <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground">
              Deposit
            </span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {fmtCurrency(order.securityDeposit.amountHeld)}
            </span>
          </>
        )}

        {onClick && (
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 mt-1 group-hover:text-foreground transition-colors" />
        )}
      </div>
    </Wrapper>
  );
}
