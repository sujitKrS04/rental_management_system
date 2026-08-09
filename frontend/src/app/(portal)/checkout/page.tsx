'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Truck, Store, CreditCard, Lock, Package, CheckCircle2, AlertCircle, Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/domain/FormField';
import { fmtCurrency } from '@/components/portal/OrderCard';
import { useCartStore } from '@/store/cartStore';
import { ordersApi, type CreateOrderPayload } from '@/lib/portalApi';
import { CheckoutSchema } from '@/lib/validation';

const TAX_RATE = 0.18;

// ── Section wrapper ───────────────────────────────────────────────────────────

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <div className="surface p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-7 h-7 bg-ink text-paper text-xs font-bold font-mono flex items-center justify-center shrink-0">
          {step}
        </div>
        <h2 className="font-display font-semibold text-base">{title}</h2>
      </div>
      {children}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCartStore();

  const sub = subtotal();
  const tax = Math.round(sub * TAX_RATE * 100) / 100;
  const total = sub + tax;

  // Delivery
  const [deliveryMethod, setDeliveryMethod] = useState<'SHIPPING' | 'STORE_PICKUP'>('STORE_PICKUP');

  // Address
  const [address, setAddress] = useState({
    line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', phone: '',
  });

  // Payment
  const [payment, setPayment] = useState({
    cardNumber: '', expiry: '', cvv: '', method: 'card',
  });

  // State
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<{ orderId: string; orderNo: string; depositAmount: number } | null>(null);

  useEffect(() => {
    if (items.length === 0 && !success) {
      router.push('/cart');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0 && !success) return null;

  function addr(field: keyof typeof address) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setAddress((a) => ({ ...a, [field]: e.target.value }));
  }

  async function handlePlaceOrder() {
    setError('');

    // Zod validation — mirrors backend CreateOrderSchema
    const result = CheckoutSchema.safeParse({
      deliveryMethod,
      shippingAddress: deliveryMethod === 'SHIPPING' ? address : undefined,
      cardNumber: payment.cardNumber,
      expiry: payment.expiry,
      cvv: payment.cvv,
    });

    if (!result.success) {
      const firstError = result.error.issues[0];
      setError(firstError?.message ?? 'Please check your inputs and try again.');
      return;
    }

    setPlacing(true);
    setError('');

    try {
      const payload: CreateOrderPayload = {
        lines: items.map((item) => ({
          variantId: item.variantId,
          rentalPeriodId: item.rentalPeriodId,
          quantity: item.quantity,
          numberOfPeriods: item.numberOfPeriods,
          startDate: new Date(item.startDate).toISOString(),
        })),
        deliveryMethod,
        paymentMethod: payment.method,
        ...(deliveryMethod === 'SHIPPING' && {
          shippingAddress: {
            line1: address.line1,
            line2: address.line2 || undefined,
            city: address.city,
            state: address.state,
            postalCode: address.postalCode,
            country: address.country,
            phone: address.phone,
          },
        }),
      };

      const res = await ordersApi.create(payload);
      clearCart();
      setSuccess({
        orderId: res.data.orderId,
        orderNo: res.data.orderNo,
        depositAmount: res.data.depositAmount,
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Order failed. Please try again.');
    } finally {
      setPlacing(false);
    }
  }

  // ── Success state ─────────────────────────────────────────────────────────

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center space-y-5">
        <div className="w-16 h-16 bg-emerald/10 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-emerald" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold">Order Confirmed!</h1>
          <p className="text-muted-foreground mt-1">
            Order <span className="font-mono font-semibold text-foreground">{success.orderNo}</span> has been placed.
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Security deposit of <strong>{fmtCurrency(success.depositAmount)}</strong> is held.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap justify-center">
          <Button
            id="view-order-btn"
            onClick={() => router.push(`/my-orders/${success.orderId}`)}
          >
            View Order & Invoice
          </Button>
          <Button
            id="continue-shopping-success-btn"
            variant="outline"
            onClick={() => router.push('/catalog')}
          >
            Continue Shopping
          </Button>
        </div>
      </div>
    );
  }

  // ── Checkout form ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
        <Lock className="w-6 h-6 text-emerald" />
        Checkout
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">

          {/* ── Section 1: Cart Review ── */}
          <Section step={1} title="Cart Review">
            <div className="space-y-2">
              {items.map((item) => (
                <div key={item.key} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                  <div className="flex items-center gap-2">
                    <Package className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span className="font-medium">{item.productName}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">{item.variantSku}</span>
                  </div>
                  <span className="tabular-nums font-medium shrink-0 ml-4">{fmtCurrency(item.lineTotal)}</span>
                </div>
              ))}
            </div>
          </Section>

          {/* ── Section 2: Delivery Method ── */}
          <Section step={2} title="Delivery Method">
            <div className="grid grid-cols-2 gap-3">
              {([
                { value: 'STORE_PICKUP', label: 'Store Pickup', icon: Store, desc: 'Collect at our location' },
                { value: 'SHIPPING', label: 'Delivery', icon: Truck, desc: 'Shipped to your address' },
              ] as const).map(({ value, label, icon: Icon, desc }) => (
                <button
                  key={value}
                  id={`delivery-${value.toLowerCase()}`}
                  onClick={() => setDeliveryMethod(value)}
                  className={`flex flex-col items-center gap-2 p-4 border-2 transition-all text-sm
                    ${deliveryMethod === value
                      ? 'border-emerald bg-emerald/5 text-foreground'
                      : 'border-border hover:border-ink/30 text-muted-foreground'
                    }`}
                >
                  <Icon className={`w-6 h-6 ${deliveryMethod === value ? 'text-emerald' : ''}`} strokeWidth={1.5} />
                  <span className="font-semibold">{label}</span>
                  <span className="text-xs opacity-70">{desc}</span>
                </button>
              ))}
            </div>

            {/* Address form */}
            {deliveryMethod === 'SHIPPING' && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Address Line 1" htmlFor="addr-line1" required className="sm:col-span-2">
                  <Input id="addr-line1" value={address.line1} onChange={addr('line1')} placeholder="Street address" />
                </FormField>
                <FormField label="Address Line 2" htmlFor="addr-line2" className="sm:col-span-2">
                  <Input id="addr-line2" value={address.line2} onChange={addr('line2')} placeholder="Apartment, suite (optional)" />
                </FormField>
                <FormField label="City" htmlFor="addr-city" required>
                  <Input id="addr-city" value={address.city} onChange={addr('city')} />
                </FormField>
                <FormField label="State" htmlFor="addr-state" required>
                  <Input id="addr-state" value={address.state} onChange={addr('state')} />
                </FormField>
                <FormField label="Postal Code" htmlFor="addr-pin" required>
                  <Input id="addr-pin" value={address.postalCode} onChange={addr('postalCode')} />
                </FormField>
                <FormField label="Phone" htmlFor="addr-phone" required>
                  <Input id="addr-phone" value={address.phone} onChange={addr('phone')} type="tel" />
                </FormField>
              </div>
            )}
          </Section>

          {/* ── Section 3: Payment ── */}
          <Section step={3} title="Payment Information">
            <div className="flex items-center gap-2 mb-4 text-xs text-muted-foreground">
              <Lock className="w-3 h-3" />
              Demo payment — no real transaction occurs
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Card Number" htmlFor="card-number" required className="sm:col-span-2">
                <Input
                  id="card-number"
                  className="font-mono"
                  placeholder="4242 4242 4242 4242"
                  maxLength={19}
                  value={payment.cardNumber}
                  onChange={(e) => setPayment((p) => ({ ...p, cardNumber: e.target.value }))}
                />
              </FormField>
              <FormField label="Expiry" htmlFor="card-expiry" required>
                <Input
                  id="card-expiry"
                  className="font-mono"
                  placeholder="MM/YY"
                  maxLength={5}
                  value={payment.expiry}
                  onChange={(e) => setPayment((p) => ({ ...p, expiry: e.target.value }))}
                />
              </FormField>
              <FormField label="CVV" htmlFor="card-cvv" required>
                <Input
                  id="card-cvv"
                  className="font-mono"
                  placeholder="123"
                  maxLength={4}
                  type="password"
                  value={payment.cvv}
                  onChange={(e) => setPayment((p) => ({ ...p, cvv: e.target.value }))}
                />
              </FormField>
            </div>
          </Section>
        </div>

        {/* ── Order Summary Sidebar ── */}
        <div className="lg:col-span-1">
          <div className="surface p-5 space-y-3 sticky top-20">
            <h2 className="font-display font-semibold">Order Total</h2>

            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">{fmtCurrency(sub)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST (18%)</span>
                <span className="tabular-nums">{fmtCurrency(tax)}</span>
              </div>
              <div className="flex justify-between">
                <span>Security Deposit</span>
                <span className="tabular-nums text-foreground font-medium">at checkout</span>
              </div>
            </div>

            <div className="border-t border-dashed border-border pt-3 flex justify-between items-baseline font-display font-bold">
              <span>Total</span>
              <span className="text-xl tabular-nums">{fmtCurrency(total)}</span>
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-crimson/5 border border-crimson/20 p-3 text-xs text-crimson">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            <Button
              id="place-order-btn"
              className="w-full"
              disabled={placing}
              onClick={handlePlaceOrder}
            >
              {placing ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Processing…</>
              ) : (
                <><CreditCard className="w-4 h-4" /> Place Order</>
              )}
            </Button>
            <p className="text-[10px] text-muted-foreground text-center">
              By placing your order you agree to our rental terms.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
