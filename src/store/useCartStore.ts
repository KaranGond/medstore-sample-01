"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartItem, Product } from "@/lib/types";

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, quantity?: number) => void;
  updateQty: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      addItem: (product, quantity = 1) =>
        set((state) => {
          const idx = state.items.findIndex((i) => i.productId === product.id);
          if (idx >= 0) {
            const next = [...state.items];
            const newQty = Math.min(
              product.stock || 99,
              next[idx].quantity + quantity
            );
            next[idx] = {
              ...next[idx],
              quantity: Math.max(1, newQty),
              stock: product.stock,
            };
            return { items: next, isOpen: true };
          }
          return {
            items: [
              ...state.items,
              {
                productId: product.id,
                slug: product.slug,
                name: product.name,
                brand: product.brand,
                sku: product.sku,
                price: product.price,
                mrp: product.mrp,
                dosage: product.dosage,
                packSize: product.pack_size,
                form: product.form,
                accentColor: product.accent_color,
                requiresRx: product.requires_rx,
                stock: product.stock,
                quantity: Math.min(Math.max(1, quantity), product.stock || 99),
              },
            ],
            isOpen: true,
          };
        }),
      updateQty: (productId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((i) => i.productId !== productId) };
          }
          return {
            items: state.items.map((i) =>
              i.productId === productId
                ? { ...i, quantity: Math.min(quantity, i.stock || 99) }
                : i
            ),
          };
        }),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "medaura_cart_v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
    }
  )
);

export function useCartHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  return hydrated;
}

export function getCartSubtotal(items: CartItem[]): number {
  return (
    Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) /
    100
  );
}

export function getCartCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}
