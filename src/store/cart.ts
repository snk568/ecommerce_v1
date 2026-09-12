'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { CART_STORAGE_KEY } from '@/lib/constants';
import { sumLines, sumSavings } from '@/lib/money';

import type { CatalogProduct } from '@/types/catalog';

export type CartLine = {
  productId: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  contentEn?: string;
  contentTa?: string;
  /** Pre-resolved unit label, so the drawer needs no locale lookup per line. */
  unit?: string;
  /** Display only — the server re-reads live prices before saving an enquiry. */
  sellingPrice: number;
  factoryPrice: number | null;
  imageUrl?: string;
  quantity: number;
};

type CartState = {
  lines: CartLine[];
  hydrated: boolean;
  /**
   * Whether the selection drawer is open.
   *
   * App-level UI state rather than the header's own, because the header is no
   * longer the only thing that opens it — the bottom bar does too, and two
   * components each owning a `useState` would render two drawers.
   *
   * Not persisted: reopening the site should not reopen the drawer.
   */
  drawerOpen: boolean;
  add: (product: CatalogProduct, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  setDrawerOpen: (open: boolean) => void;
};

function toLine(product: CatalogProduct, quantity: number): CartLine {
  return {
    productId: product.id,
    slug: product.slug,
    nameEn: product.name.en,
    nameTa: product.name.ta,
    contentEn: product.content?.en,
    contentTa: product.content?.ta,
    unit: product.content?.en,
    sellingPrice: product.sellingPrice,
    factoryPrice: product.factoryPrice,
    imageUrl: product.images[0]?.url,
    quantity,
  };
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      hydrated: false,
      drawerOpen: false,

      add: (product, quantity = 1) =>
        set((state) => {
          const existing = state.lines.find((line) => line.productId === product.id);

          if (existing) {
            return {
              lines: state.lines.map((line) =>
                line.productId === product.id
                  ? { ...line, quantity: Math.min(999, line.quantity + quantity) }
                  : line
              ),
            };
          }

          return { lines: [...state.lines, toLine(product, quantity)] };
        }),

      setQuantity: (productId, quantity) =>
        set((state) => ({
          lines:
            quantity < 1
              ? state.lines.filter((line) => line.productId !== productId)
              : state.lines.map((line) =>
                  line.productId === productId
                    ? { ...line, quantity: Math.min(999, quantity) }
                    : line
                ),
        })),

      remove: (productId) =>
        set((state) => ({ lines: state.lines.filter((line) => line.productId !== productId) })),

      clear: () => set({ lines: [] }),

      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
    }),
    {
      name: CART_STORAGE_KEY,
      partialize: (state) => ({ lines: state.lines }),
      /**
       * Marks hydration complete so components can avoid rendering a count that
       * differs between the server HTML and the restored localStorage state.
       */
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    }
  )
);

export function useCartTotals() {
  const lines = useCart((state) => state.lines);
  return {
    subtotal: sumLines(lines),
    savings: sumSavings(lines),
    /** Total units across every line — shown inside the drawer. */
    unitCount: lines.reduce((total, line) => total + line.quantity, 0),
    /** Distinct products — what the header badge and drawer title show. */
    lineCount: lines.length,
  };
}
