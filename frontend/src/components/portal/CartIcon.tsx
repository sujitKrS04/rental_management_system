'use client';

import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';

export function CartIcon() {
  const totalItems = useCartStore((s) => s.totalItems());

  return (
    <Link
      href="/cart"
      id="cart-nav-icon"
      className="relative flex items-center gap-1.5 px-2.5 py-1.5 text-paper/60 hover:text-paper transition-colors"
      aria-label={`Cart (${totalItems} items)`}
    >
      <ShoppingCart className="w-4 h-4" strokeWidth={1.75} />
      {totalItems > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 bg-violet text-ink
                         text-[9px] font-bold font-mono flex items-center justify-center px-0.5">
          {totalItems > 99 ? '99+' : totalItems}
        </span>
      )}
    </Link>
  );
}
