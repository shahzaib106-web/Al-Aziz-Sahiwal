"use client";

import { useCartStore } from "@/features/cart/store";

export function useCartSummary() {
  const items = useCartStore((s) => s.items);
  const subtotal = items.reduce((sum, i) => sum + i.unitPricePkr * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  return { items, count, subtotal };
}
