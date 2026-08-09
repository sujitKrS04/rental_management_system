'use client';

import { useRouter } from 'next/navigation';
import { Search, RefreshCw, Package } from 'lucide-react';
import { useState, useMemo } from 'react';
import { ProductCard } from '@/components/portal/ProductCard';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useApi } from '@/hooks/useApi';
import { catalogApi } from '@/lib/portalApi';

export default function CatalogPage() {
  const router = useRouter();
  const { data: products, loading, error, refresh } = useApi(
    () => catalogApi.listProducts().then((r) => r.data),
  );

  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!products) return [];
    if (!search.trim()) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q)),
    );
  }, [products, search]);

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
        <Button id="refresh-catalog" variant="outline" size="sm" onClick={refresh}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
        <Input
          id="catalog-search"
          className="pl-9"
          placeholder="Search products or SKU…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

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
          title={search ? "No Matching Products" : "No Products Available"}
          description={
            search
              ? `No products match your search "${search}". Try adjusting your keyword or filter.`
              : "Our catalog is currently being updated with new equipment. Please check back shortly."
          }
          action={
            search
              ? {
                  label: "Clear Search",
                  onClick: () => setSearch(""),
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
