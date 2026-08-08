'use client';

import React from 'react';
import { Package, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { fmtCurrency } from './OrderCard';
import type { CatalogProduct } from '@/lib/portalApi';

interface ProductCardProps {
  product: CatalogProduct;
  onView: (id: string) => void;
}

export function ProductCard({ product, onView }: ProductCardProps) {
  // Find the lowest price across all pricelist items for this product
  const prices = product.priceListItems.map((p) => Number(p.pricePerUnit));
  const lowestPrice = prices.length > 0 ? Math.min(...prices) : null;
  const lowestPriceItem = lowestPrice != null
    ? product.priceListItems.find((p) => Number(p.pricePerUnit) === lowestPrice)
    : null;

  const totalStock = product.variants.reduce((s, v) => s + v.stockQuantity, 0);
  const inStock = totalStock > 0;

  return (
    <div
      id={`product-card-${product.id}`}
      className="group flex flex-col border border-border bg-card overflow-hidden
                 hover:border-ink/30 hover:shadow-[0_6px_30px_-8px_rgba(0,0,0,0.12)]
                 transition-all duration-200"
    >
      {/* Top colour band (amber = available, muted = out of stock) */}
      <div className={`h-1.5 w-full ${inStock ? 'bg-amber' : 'bg-border'}`} />

      {/* Body */}
      <div className="flex flex-col flex-1 p-5">
        {/* Icon + stock badge */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="w-10 h-10 bg-ink/5 border border-border flex items-center justify-center shrink-0">
            <Package className="w-5 h-5 text-ink/40" strokeWidth={1.5} />
          </div>
          <Badge variant={inStock ? 'active' : 'muted'} className="text-[10px]">
            {inStock ? `${totalStock} in stock` : 'Out of stock'}
          </Badge>
        </div>

        {/* Name */}
        <h3 className="font-display font-semibold text-sm leading-snug line-clamp-2 mb-1">
          {product.name}
        </h3>

        {/* Description */}
        {product.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
            {product.description}
          </p>
        )}

        {/* Variant count */}
        <p className="text-[11px] text-muted-foreground font-mono mb-3">
          {product.variants.length} variant{product.variants.length !== 1 ? 's' : ''}
        </p>

        {/* Price */}
        <div className="mt-auto pt-3 border-t border-border">
          {lowestPriceItem ? (
            <div className="flex items-baseline gap-1.5">
              <Tag className="w-3 h-3 text-teal shrink-0" />
              <span className="text-xs text-muted-foreground">from</span>
              <span className="font-display font-bold text-sm tabular-nums">
                {fmtCurrency(lowestPriceItem.pricePerUnit)}
              </span>
              <span className="text-[10px] text-muted-foreground">
                / {lowestPriceItem.rentalPeriod.name}
              </span>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground italic">No pricing configured</span>
          )}
        </div>
      </div>

      {/* CTA */}
      <div className="px-5 pb-5">
        <Button
          id={`view-product-${product.id}`}
          className="w-full"
          variant={inStock ? 'default' : 'outline'}
          disabled={!inStock}
          onClick={() => onView(product.id)}
        >
          {inStock ? 'View & Book' : 'Unavailable'}
        </Button>
      </div>
    </div>
  );
}
