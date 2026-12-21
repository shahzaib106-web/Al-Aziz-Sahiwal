"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CartItem, CartOptionSelection } from "@/types/cart";
import type { Portion } from "@/types/menu";

export const CART_STORAGE_KEY = "al-aziz-cart-v1";

export interface AddCartPayload {
  menuItemId: string;
  nameEn: string;
  nameUr: string;
  imageUrl: string;
  portion: Portion;
  unitPricePkr: number;
  quantity: number;
  instructions?: string;
  options?: CartOptionSelection[];
  openDrawer?: boolean;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  notice: string | null;
  lastAddedKey: string | null;
  addItem: (payload: AddCartPayload) => string;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  updateInstructions: (key: string, instructions: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  setNotice: (notice: string | null) => void;
}

export function makeCartKey(
  menuItemId: string,
  portion: Portion,
  instructions = "",
  options: CartOptionSelection[] = []
): string {
  const optPart = [...options]
    .map((o) => o.id)
    .sort()
    .join(",");
  return `${menuItemId}:${portion}:${optPart}:${instructions.trim().toLowerCase()}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      notice: null,
      lastAddedKey: null,
      addItem: (payload) => {
        const instructions = (payload.instructions || "").trim().slice(0, 500);
        const options = payload.options || [];
        const key = makeCartKey(payload.menuItemId, payload.portion, instructions, options);
        const qty = Math.max(1, Math.min(50, Math.floor(payload.quantity || 1)));
        set((state) => {
          const existing = state.items.find((i) => i.key === key);
          const items = existing
            ? state.items.map((i) =>
                i.key === key ? { ...i, quantity: Math.min(50, i.quantity + qty) } : i
              )
            : [
                ...state.items,
                {
                  key,
                  menuItemId: payload.menuItemId,
                  nameEn: payload.nameEn,
                  nameUr: payload.nameUr,
                  imageUrl: payload.imageUrl,
                  portion: payload.portion,
                  unitPricePkr: payload.unitPricePkr,
                  quantity: qty,
                  instructions,
                  options
                }
              ];
          return {
            items,
            lastAddedKey: key,
            notice: `${payload.nameEn} (${payload.portion}) added to your order`,
            isOpen: payload.openDrawer ?? state.isOpen
          };
        });
        return key;
      },
      removeItem: (key) =>
        set((state) => ({ items: state.items.filter((i) => i.key !== key) })),
      updateQuantity: (key, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.key === key
              ? { ...i, quantity: Math.max(1, Math.min(50, Math.floor(quantity))) }
              : i
          )
        })),
      updateInstructions: (key, instructions) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.key === key ? { ...i, instructions: instructions.slice(0, 500) } : i
          )
        })),
      clearCart: () => set({ items: [], notice: null }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      setNotice: (notice) => set({ notice })
    }),
    {
      name: CART_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items })
    }
  )
);

export function useCartCount(): number {
  return useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
}

export function useCartSubtotal(): number {
  return useCartStore((s) => s.items.reduce((sum, i) => sum + i.unitPricePkr * i.quantity, 0));
}
