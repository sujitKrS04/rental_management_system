/**
 * Cart Store — client-side only, persisted to sessionStorage.
 * No DB cart table (PDF doesn't specify one; auth is required at checkout).
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface CartItem {
  /** Unique key: variantId + rentalPeriodId + startDate */
  key: string;
  variantId: string;
  variantSku: string;
  productId: string;
  productName: string;
  rentalPeriodId: string;
  periodName: string;
  /** LateFeeUnit */
  periodUnit: string;
  periodDuration: number;
  quantity: number;
  numberOfPeriods: number;
  /** Price per period per unit from pricelist */
  unitPrice: number;
  startDate: string;
  /** Auto-computed: startDate + periodDuration × numberOfPeriods × unit */
  endDate: string;
  /** unitPrice × quantity × numberOfPeriods */
  lineTotal: number;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'key'>) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  updatePeriods: (key: string, numberOfPeriods: number, endDate: string) => void;
  clearCart: () => void;
  totalItems: () => number;
  subtotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => {
        const key = `${item.variantId}::${item.rentalPeriodId}::${item.startDate}`;
        set((state) => {
          const existing = state.items.find((i) => i.key === key);
          if (existing) {
            // Increment quantity if same variant+period+date
            return {
              items: state.items.map((i) =>
                i.key === key
                  ? {
                      ...i,
                      quantity: i.quantity + item.quantity,
                      lineTotal: i.unitPrice * (i.quantity + item.quantity) * i.numberOfPeriods,
                    }
                  : i,
              ),
            };
          }
          return { items: [...state.items, { ...item, key }] };
        });
      },

      removeItem: (key) =>
        set((state) => ({ items: state.items.filter((i) => i.key !== key) })),

      updateQuantity: (key, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.key === key
              ? { ...i, quantity, lineTotal: i.unitPrice * quantity * i.numberOfPeriods }
              : i,
          ),
        })),

      updatePeriods: (key, numberOfPeriods, endDate) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.key === key
              ? {
                  ...i,
                  numberOfPeriods,
                  endDate,
                  lineTotal: i.unitPrice * i.quantity * numberOfPeriods,
                }
              : i,
          ),
        })),

      clearCart: () => set({ items: [] }),

      totalItems: () => get().items.reduce((s, i) => s + i.quantity, 0),

      subtotal: () => get().items.reduce((s, i) => s + i.lineTotal, 0),
    }),
    {
      name: 'rms-cart',
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
