'use client';

import { useRouter } from 'next/navigation';
import { Search, RefreshCw, Package, SlidersHorizontal, X } from 'lucide-react';
import { useState, useMemo } from 'react';
import { ProductCard } from '@/components/portal/ProductCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useApi } from '@/hooks/useApi';
import { catalogApi, type CatalogProduct, type RentalPeriod } from '@/lib/portalApi';

// ── Attribute helpers ─────────────────────────────────────────────────────────
// Variants store brand/color as generic attribute values; this normalizes access.

function getAttrValue(product: CatalogProduct, attrName: string): string[] {
  const values: string[] = [];
  for (const v of product.variants) {
    for (const av of v.attributeValues) {
      if (av.attributeValue.attribute.name.toLowerCase() === attrName.toLowerCase()) {
        if (av.attributeValue.value && !values.includes(av.attributeValue.value)) {
          values.push(av.attributeValue.value);
        }
      }
    }
  }
  return values;
}

function getMinPrice(product: CatalogProduct): number {
  const prices = product.priceListItems.map((p) => p.pricePerUnit);
  return prices.length ? Math.min(...prices) : 0;
}

export default function CatalogPage() {
  const router = useRouter();
  const { data: products, loading, error, refresh } = useApi(
    () => catalogApi.listProducts().then((r) => r.data),
  );
  const { data: rentalPeriods } = useApi(
    () => catalogApi.listRentalPeriods().then((r) => r),
  );

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [priceMax, setPriceMax] = useState<number | null>(null);
  const [selectedRentalPeriodId, setSelectedRentalPeriodId] = useState('');

  // Derive facets from loaded products
  // NOTE: Server-side filtering would be the next step if the catalog grew beyond
  // a few hundred products — client-side is appropriate for a single-location demo dataset.
  const brands = useMemo(() => {
    if (!products) return [];
    return [...new Set(products.flatMap((p) => getAttrValue(p, 'brand')))].sort();
  }, [products]);

  const colors = useMemo(() => {
    if (!products) return [];
    return [...new Set(products.flatMap((p) => getAttrValue(p, 'color')))].sort();
  }, [products]);

  const maxPrice = useMemo(() => {
    if (!products) return 10000;
    const all = products.flatMap((p) => p.priceListItems.map((i) => i.pricePerUnit));
    return all.length ? Math.ceil(Math.max(...all)) : 10000;
  }, [products]);

  const activePeriods: RentalPeriod[] = useMemo(() => {
    const r = rentalPeriods as { data: RentalPeriod[] } | null;
    return r?.data ?? [];
  }, [rentalPeriods]);

  const filtered = useMemo(() => {
    if (!products) return [];
    return products.filter((p) => {
      // Text search
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q));
        if (!match) return false;
      }
      // Brand filter
      if (selectedBrands.length) {
        const pBrands = getAttrValue(p, 'brand');
        if (!selectedBrands.some((b) => pBrands.includes(b))) return false;
      }
      // Color filter
      if (selectedColors.length) {
        const pColors = getAttrValue(p, 'color');
        if (!selectedColors.some((c) => pColors.includes(c))) return false;
      }
      // Price max
      if (priceMax !== null) {
        const min = getMinPrice(p);
        if (min > priceMax) return false;
      }
      // Rental period filter
      if (selectedRentalPeriodId) {
        const hasPeriod = p.priceListItems.some(
          (i) => i.rentalPeriod.id === selectedRentalPeriodId,
        );
        if (!hasPeriod) return false;
      }
      return true;
    });
  }, [products, search, selectedBrands, selectedColors, priceMax, selectedRentalPeriodId]);

  const hasActiveFilters =
    selectedBrands.length > 0 ||
    selectedColors.length > 0 ||
    priceMax !== null ||
    selectedRentalPeriodId !== '';

  function clearAllFilters() {
    setSelectedBrands([]);
    setSelectedColors([]);
    setPriceMax(null);
    setSelectedRentalPeriodId('');
    setSearch('');
  }

  function toggleBrand(b: string) {
    setSelectedBrands((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b],
    );
  }
  function toggleColor(c: string) {
    setSelectedColors((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Package className="w-6 h-6 text-emerald" />
            Rental Catalog
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Browse available products and start a rental booking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            id="toggle-filters-btn"
            variant={showFilters ? 'emerald' : 'outline'}
            size="sm"
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
            {hasActiveFilters && (
              <span className="ml-1 bg-paper text-foreground text-[10px] font-mono px-1 rounded">
                {[selectedBrands.length, selectedColors.length, priceMax !== null ? 1 : 0, selectedRentalPeriodId ? 1 : 0].reduce((a, b) => a + b, 0)}
              </span>
            )}
          </Button>
          <Button id="refresh-catalog" variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Search + filter bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          <Input
            id="catalog-search"
            className="pl-9"
            placeholder="Search products or SKU…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {hasActiveFilters && (
          <Button variant="outline" size="sm" onClick={clearAllFilters} className="shrink-0">
            <X className="w-3.5 h-3.5" />
            Clear filters
          </Button>
        )}
      </div>

      {/* Filter panel — collapsible */}
      {showFilters && (
        <div className="surface p-4 border border-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Brand */}
          {brands.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Brand</p>
              <div className="space-y-1.5">
                {brands.map((b) => (
                  <label key={b} className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      className="w-3.5 h-3.5 accent-emerald"
                      checked={selectedBrands.includes(b)}
                      onChange={() => toggleBrand(b)}
                    />
                    <span className="text-sm group-hover:text-foreground transition-colors">{b}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Color */}
          {colors.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Color</p>
              <div className="space-y-1.5">
                {colors.map((c) => (
                  <label key={c} className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      className="w-3.5 h-3.5 accent-emerald"
                      checked={selectedColors.includes(c)}
                      onChange={() => toggleColor(c)}
                    />
                    <span className="text-sm group-hover:text-foreground transition-colors">{c}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Max price */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Max Price <span className="font-mono text-foreground">{priceMax !== null ? `₹${priceMax}` : 'Any'}</span>
            </p>
            <input
              id="filter-price-max"
              type="range"
              min={0}
              max={maxPrice}
              step={Math.max(1, Math.floor(maxPrice / 50))}
              value={priceMax ?? maxPrice}
              onChange={(e) => setPriceMax(Number(e.target.value))}
              className="w-full accent-emerald"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground font-mono mt-1">
              <span>₹0</span>
              <span>₹{maxPrice}</span>
            </div>
          </div>

          {/* Rental period */}
          {activePeriods.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Rental Period</p>
              <select
                id="filter-rental-period"
                value={selectedRentalPeriodId}
                onChange={(e) => setSelectedRentalPeriodId(e.target.value)}
                className="w-full border border-border bg-background text-sm px-2 py-1.5 text-foreground focus:outline-none focus:border-emerald"
              >
                <option value="">Any period</option>
                {activePeriods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.duration} {p.unit.toLowerCase()})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="surface p-4 border-crimson/20 bg-crimson/5 text-sm text-crimson">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 bg-muted animate-pulse border border-border" />
          ))}
        </div>
      )}

      {/* Product grid */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((product, idx) => (
            <div
              key={product.id}
              className={`animate-stagger stagger-${Math.min(idx + 1, 8)}`}
            >
              <ProductCard
                product={product}
                onView={(id) => router.push(`/catalog/${id}`)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && filtered.length === 0 && !error && (
        <EmptyState
          icon={Package}
          title={hasActiveFilters || search ? 'No Matching Products' : 'No Products Available'}
          description={
            hasActiveFilters || search
              ? 'No products match your current filters. Try adjusting them or clearing all filters.'
              : 'Our catalog is currently being updated with new equipment. Please check back shortly.'
          }
          action={
            hasActiveFilters || search
              ? { label: 'Clear All Filters', onClick: clearAllFilters }
              : undefined
          }
        />
      )}
    </div>
  );
}
