'use client';

import { useRouter } from 'next/navigation';
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCartStore } from '@/store/cartStore';
import { fmtCurrency } from '@/components/portal/OrderCard';

const TAX_RATE = 0.18;

export default function CartPage() {
  const router = useRouter();
  const { items, removeItem, updateQuantity, clearCart, subtotal } = useCartStore();

  const sub = subtotal();
  const tax = Math.round(sub * TAX_RATE * 100) / 100;
  const total = sub + tax;
  const estimatedDeposit = Math.round(total * 0.2 * 100) / 100;

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
        <ShoppingCart className="w-12 h-12 text-muted-foreground/30" strokeWidth={1} />
        <h2 className="font-display text-xl font-semibold">Your cart is empty</h2>
        <p className="text-sm text-muted-foreground">Browse the catalog to add rental items.</p>
        <Button id="browse-catalog-btn" onClick={() => router.push('/catalog')}>
          Browse Catalog
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
          <ShoppingCart className="w-6 h-6 text-emerald" />
          Cart ({items.length} {items.length === 1 ? 'item' : 'items'})
        </h1>
        <Button
          id="clear-cart-btn"
          variant="ghost"
          size="sm"
          className="text-crimson hover:text-crimson hover:bg-crimson/10 text-xs"
          onClick={clearCart}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear cart
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Line items ── */}
        <div className="lg:col-span-2 space-y-3">
          {items.map((item) => (
            <div
              key={item.key}
              id={`cart-item-${item.variantId}`}
              className="surface p-4 flex gap-4"
            >
              {/* Icon */}
              <div className="w-10 h-10 bg-ink/5 border border-border flex items-center justify-center shrink-0">
                <Package className="w-5 h-5 text-ink/30" strokeWidth={1.5} />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-sm leading-tight">{item.productName}</h3>
                <p className="font-mono text-[10px] text-muted-foreground mt-0.5">{item.variantSku}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {item.periodName} · {item.numberOfPeriods} period{item.numberOfPeriods > 1 ? 's' : ''} ·{' '}
                  {new Date(item.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  {' → '}
                  {new Date(item.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {fmtCurrency(item.unitPrice)} × {item.quantity} qty × {item.numberOfPeriods} period{item.numberOfPeriods > 1 ? 's' : ''}
                </p>
              </div>

              {/* Qty controls + remove */}
              <div className="flex flex-col items-end justify-between gap-2 shrink-0">
                <span className="font-display font-bold text-sm tabular-nums">
                  {fmtCurrency(item.lineTotal)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    id={`dec-${item.key}`}
                    className="w-6 h-6 border border-border flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40 text-xs"
                    disabled={item.quantity <= 1}
                    onClick={() => updateQuantity(item.key, item.quantity - 1)}
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="font-mono text-xs w-4 text-center">{item.quantity}</span>
                  <button
                    id={`inc-${item.key}`}
                    className="w-6 h-6 border border-border flex items-center justify-center hover:bg-muted transition-colors text-xs"
                    onClick={() => updateQuantity(item.key, item.quantity + 1)}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    id={`remove-${item.key}`}
                    className="w-6 h-6 flex items-center justify-center text-crimson/60 hover:text-crimson transition-colors ml-1"
                    onClick={() => removeItem(item.key)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Order summary ── */}
        <div className="lg:col-span-1">
          <div className="surface p-5 space-y-3 sticky top-20">
            <h2 className="font-display font-semibold">Order Summary</h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="tabular-nums">{fmtCurrency(sub)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>GST (18%)</span>
                <span className="tabular-nums">{fmtCurrency(tax)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Security Deposit *</span>
                <span className="tabular-nums">~{fmtCurrency(estimatedDeposit)}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-border pt-3">
              <div className="flex justify-between items-baseline font-display font-bold">
                <span>Total</span>
                <span className="text-lg tabular-nums">{fmtCurrency(total)}</span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                * Deposit estimate; exact amount confirmed at checkout
              </p>
            </div>

            <Button
              id="checkout-btn"
              className="w-full"
              onClick={() => router.push('/checkout')}
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              id="continue-shopping-btn"
              variant="outline"
              className="w-full"
              onClick={() => router.push('/catalog')}
            >
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
