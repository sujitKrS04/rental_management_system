'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import {
  ArrowLeft, ShoppingCart, Plus, Minus, ChevronRight, Tag, Package,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useApi } from '@/hooks/useApi';
import { catalogApi, type ProductVariant, type PriceListItem } from '@/lib/portalApi';
import { useCartStore } from '@/store/cartStore';
import { fmtCurrency } from '@/components/portal/OrderCard';

// ── Date helpers ──────────────────────────────────────────────────────────────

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

function toDateInput(d: Date) {
  return d.toISOString().slice(0, 10);
}

function todayStr() {
  return toDateInput(new Date());
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);

  const { data: product, loading, error } = useApi(
    () => catalogApi.getProduct(productId).then((r) => r.data),
    [productId],
  );

  // ── Selection state ────────────────────────────────────────────────────────
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedPriceItemId, setSelectedPriceItemId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [numberOfPeriods, setNumberOfPeriods] = useState(1);
  const [startDate, setStartDate] = useState(todayStr());
  const [added, setAdded] = useState(false);

  // Compute selected objects
  const selectedVariant: ProductVariant | undefined = useMemo(
    () => product?.variants.find((v) => v.id === selectedVariantId),
    [product, selectedVariantId],
  );

  const selectedPriceItem: PriceListItem | undefined = useMemo(
    () => product?.priceListItems.find((p) => p.id === selectedPriceItemId),
    [product, selectedPriceItemId],
  );

  // Filter pricelist items relevant to the selected variant
  const relevantPriceItems: PriceListItem[] = useMemo(() => {
    if (!product) return [];
    if (!selectedVariantId) return product.priceListItems;
    return product.priceListItems.filter(
      (p) => p.variant === null || p.variant?.id === selectedVariantId,
    );
  }, [product, selectedVariantId]);

  const endDate = useMemo(() => {
    if (!selectedPriceItem) return '';
    const start = new Date(startDate);
    const end = addPeriods(start, selectedPriceItem.rentalPeriod.unit, selectedPriceItem.rentalPeriod.duration, numberOfPeriods);
    return toDateInput(end);
  }, [selectedPriceItem, startDate, numberOfPeriods]);

  const lineTotal = useMemo(() => {
    if (!selectedPriceItem) return 0;
    return Number(selectedPriceItem.pricePerUnit) * quantity * numberOfPeriods;
  }, [selectedPriceItem, quantity, numberOfPeriods]);

  function handleAddToCart() {
    if (!product || !selectedVariant || !selectedPriceItem) return;
    addItem({
      variantId: selectedVariant.id,
      variantSku: selectedVariant.sku,
      productId: product.id,
      productName: product.name,
      rentalPeriodId: selectedPriceItem.rentalPeriod.id,
      periodName: selectedPriceItem.rentalPeriod.name,
      periodUnit: selectedPriceItem.rentalPeriod.unit,
      periodDuration: selectedPriceItem.rentalPeriod.duration,
      quantity,
      numberOfPeriods,
      unitPrice: Number(selectedPriceItem.pricePerUnit),
      startDate,
      endDate,
      lineTotal,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  // ── Loading ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-96 bg-muted animate-pulse" />
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-10 bg-muted animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">{error ?? 'Product not found.'}</p>
        <Button variant="outline" className="mt-4" onClick={() => router.back()}>
          Go back
        </Button>
      </div>
    );
  }

  const canAdd = !!selectedVariant && !!selectedPriceItem && !!startDate && selectedVariant.stockQuantity >= quantity;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <button
        onClick={() => router.push('/catalog')}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Catalog
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* ── Left: product info ── */}
        <div className="lg:col-span-2 space-y-5">
          {/* Header */}
          <div>
            <div className="w-12 h-12 bg-ink/5 border border-border flex items-center justify-center mb-4">
              <Package className="w-6 h-6 text-ink/30" strokeWidth={1.5} />
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">{product.name}</h1>
            {product.description && (
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{product.description}</p>
            )}
          </div>

          {/* ── Variant selector ── */}
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-3">
              Select Variant
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => {
                const attrs = v.attributeValues.map(
                  (av) => `${av.attributeValue.attribute.name}: ${av.attributeValue.value}`,
                ).join(' · ');
                const selected = v.id === selectedVariantId;
                const outOfStock = v.stockQuantity === 0;
                return (
                  <button
                    key={v.id}
                    id={`variant-${v.id}`}
                    disabled={outOfStock}
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setSelectedPriceItemId('');
                    }}
                    className={`px-3 py-2 text-xs border transition-all text-left
                      ${selected
                        ? 'border-ink bg-ink text-paper font-semibold'
                        : outOfStock
                          ? 'border-border text-muted-foreground/40 cursor-not-allowed'
                          : 'border-border hover:border-ink/40 text-foreground'
                      }`}
                  >
                    <span className="font-mono">{v.sku}</span>
                    {attrs && <span className="ml-1 text-[10px] opacity-60">· {attrs}</span>}
                    {outOfStock && <Badge variant="muted" className="ml-1 text-[9px]">Out</Badge>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Rental Period selector ── */}
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-3">
              Rental Period
            </p>
            {relevantPriceItems.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">No pricing configured for this variant.</p>
            ) : (
              <div className="space-y-2">
                {relevantPriceItems.map((pi) => {
                  const selected = pi.id === selectedPriceItemId;
                  return (
                    <button
                      key={pi.id}
                      id={`period-${pi.id}`}
                      onClick={() => setSelectedPriceItemId(pi.id)}
                      className={`w-full flex items-center justify-between px-4 py-3 border transition-all text-left
                        ${selected
                          ? 'border-emerald bg-emerald/5 text-foreground'
                          : 'border-border hover:border-ink/30'
                        }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 border-2 rounded-full shrink-0
                          ${selected ? 'border-emerald bg-emerald' : 'border-border'}`} />
                        <div>
                          <span className="text-sm font-medium">{pi.rentalPeriod.name}</span>
                          <span className="text-xs text-muted-foreground ml-2">
                            ({pi.rentalPeriod.duration} {pi.rentalPeriod.unit.toLowerCase()})
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Tag className="w-3 h-3 text-emerald" />
                        <span className="font-display font-bold text-sm tabular-nums">
                          {fmtCurrency(pi.pricePerUnit)}
                        </span>
                        <span className="text-xs text-muted-foreground">/ period</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Right: booking config ── */}
        <div className="lg:col-span-3">
          <div className="sticky top-20 surface p-6 space-y-5">
            <h2 className="font-display font-semibold text-lg">Configure Booking</h2>

            {/* Start Date */}
            <div className="space-y-1.5">
              <label htmlFor="start-date" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Start Date
              </label>
              <Input
                id="start-date"
                type="date"
                min={todayStr()}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            {/* Number of periods */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Number of Periods
              </label>
              <div className="flex items-center gap-3">
                <button
                  id="dec-periods"
                  className="w-9 h-9 border border-border flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40"
                  disabled={numberOfPeriods <= 1}
                  onClick={() => setNumberOfPeriods((n) => Math.max(1, n - 1))}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-display font-bold text-xl w-8 text-center tabular-nums">
                  {numberOfPeriods}
                </span>
                <button
                  id="inc-periods"
                  className="w-9 h-9 border border-border flex items-center justify-center hover:bg-muted transition-colors"
                  onClick={() => setNumberOfPeriods((n) => n + 1)}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                {selectedPriceItem && (
                  <span className="text-sm text-muted-foreground">
                    × {selectedPriceItem.rentalPeriod.name}
                  </span>
                )}
              </div>
              {endDate && (
                <p className="text-xs text-muted-foreground">
                  Return by: <strong>{new Date(endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</strong>
                </p>
              )}
            </div>

            {/* Quantity */}
            <div className="space-y-1.5">
              <label htmlFor="quantity" className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Quantity
              </label>
              <div className="flex items-center gap-3">
                <button
                  id="dec-qty"
                  className="w-9 h-9 border border-border flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-display font-bold text-xl w-8 text-center tabular-nums">{quantity}</span>
                <button
                  id="inc-qty"
                  className="w-9 h-9 border border-border flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-40"
                  disabled={selectedVariant ? quantity >= selectedVariant.stockQuantity : false}
                  onClick={() => setQuantity((q) => q + 1)}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                {selectedVariant && (
                  <span className="text-xs text-muted-foreground">
                    of {selectedVariant.stockQuantity} available
                  </span>
                )}
              </div>
            </div>

            {/* Price summary */}
            {selectedPriceItem && (
              <div className="border-t border-dashed border-border pt-4 space-y-1.5">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>{fmtCurrency(selectedPriceItem.pricePerUnit)} × {quantity} qty × {numberOfPeriods} period{numberOfPeriods > 1 ? 's' : ''}</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-medium">Rental Total</span>
                  <span className="font-display font-bold text-xl tabular-nums">{fmtCurrency(lineTotal)}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  + 18% GST and security deposit calculated at checkout
                </p>
              </div>
            )}

            {/* CTA */}
            <Button
              id="add-to-cart-btn"
              className="w-full"
              disabled={!canAdd}
              onClick={handleAddToCart}
            >
              {added ? (
                <>Added! <ChevronRight className="w-4 h-4" /></>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4" />
                  Add to Cart
                </>
              )}
            </Button>
            {added && (
              <Button
                id="go-to-cart-btn"
                variant="outline"
                className="w-full"
                onClick={() => router.push('/cart')}
              >
                View Cart
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}

            {!selectedVariantId && (
              <p className="text-xs text-muted-foreground text-center">← Select a variant to continue</p>
            )}
            {selectedVariantId && !selectedPriceItemId && (
              <p className="text-xs text-muted-foreground text-center">← Choose a rental period</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
